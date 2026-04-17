import { supabase } from '@/integrations/supabase/client';

// Fallback phone — only used if no assigned Twilio number is provided
const DEFAULT_AGENT_PHONE = '+12392727178';

/**
 * Fetches an image URL and returns a base64-encoded string.
 * Returns null if the fetch fails.
 */
async function fetchImageAsBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1] || '';
        resolve(base64);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

const DASHBOARD_URL = 'https://get-myagent.com/client-panel';

interface VCardOptions {
  agentName: string;
  avatarUrl: string;
  agentRole?: string;
  userEmail?: string;
  /** The Twilio number assigned to this user — used as the TEL field in the vCard */
  agentPhoneNumber?: string;
}

/**
 * Generates a vCard (.vcf) string for the agent with enriched contact fields.
 */
async function generateVCardContent(opts: VCardOptions): Promise<string> {
  const { agentName, avatarUrl, agentRole, userEmail, agentPhoneNumber } = opts;
  // Use just the agent name — no "MyAgent AI" suffix. This is THEIR agent.
  const displayName = agentName || 'My Agent';
  const phoneNumber = agentPhoneNumber || DEFAULT_AGENT_PHONE;

  const noteParts = ['Your personal AI assistant from MyAgent'];
  noteParts.push(`Dashboard: ${DASHBOARD_URL}`);
  if (userEmail) noteParts.push(`Login: ${userEmail}`);
  noteParts.push('Text or call me anytime!');

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${displayName}`,
    `TEL;TYPE=CELL:${phoneNumber}`,
    'ORG:MyAgent AI',
  ];

  if (agentRole) {
    lines.push(`TITLE:${agentRole}`);
  }

  lines.push(`URL:${DASHBOARD_URL}`);
  lines.push(`NOTE:${noteParts.join(' | ')}`);
  lines.push('item1.URL:' + DASHBOARD_URL);
  lines.push('item1.X-ABLabel:AI Dashboard');

  if (avatarUrl) {
    const base64 = await fetchImageAsBase64(avatarUrl);
    if (base64) {
      const isJpeg = avatarUrl.includes('.jpg') || avatarUrl.includes('.jpeg');
      const type = isJpeg ? 'JPEG' : 'PNG';
      lines.push(`PHOTO;ENCODING=b;TYPE=${type}:${base64}`);
    }
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

/**
 * Simple hash for idempotency — stable string from agent name + avatar URL.
 */
function computeVCardHash(agentName: string, avatarUrl: string, twilioNumber?: string): string {
  const input = `${agentName}::${avatarUrl || ''}::${twilioNumber || ''}`;
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return `h${Math.abs(hash).toString(36)}`;
}

/**
 * Generates a vCard for the agent, uploads to Supabase Storage,
 * logs to vcard_delivery_log with hash-based idempotency,
 * and immediately triggers send-pending-vcards for instant delivery.
 */
export async function generateAndQueueVCard(
  clientProfileId: string,
  agentName: string,
  avatarUrl: string,
  phoneNumber: string,
  agentRole?: string,
  userEmail?: string,
  /** The phone number assigned to this user — appears as the phone number IN the vCard */
  assignedPhoneNumber?: string,
): Promise<{ success: boolean; error?: string; skipped?: boolean }> {
  try {
    // 1. Compute hash for idempotency
    const vcardHash = computeVCardHash(agentName, avatarUrl, assignedPhoneNumber);

    // 2. Check if already sent with this exact config
    const { data: existing } = await supabase
      .from('vcard_delivery_log')
      .select('id, status')
      .eq('client_profile_id', clientProfileId)
      .eq('vcard_hash', vcardHash)
      .eq('status', 'sent')
      .limit(1);

    if (existing?.length) {
      console.log('[vCard] Already sent with this config, skipping');
      return { success: true, skipped: true };
    }

    // 3. Generate vCard content
    const vcfContent = await generateVCardContent({ agentName, avatarUrl, agentRole, userEmail, agentPhoneNumber: assignedPhoneNumber });
    const vcfBlob = new Blob([vcfContent], { type: 'text/vcard' });

    // 4. Upload to Supabase Storage
    const safeName = (agentName || 'agent').replace(/[^a-zA-Z0-9_-]/g, '_');
    const storagePath = `clients/${clientProfileId}/vcard/${safeName}.vcf`;

    const { error: uploadError } = await supabase.storage
      .from('client-intake-docs')
      .upload(storagePath, vcfBlob, {
        contentType: 'text/vcard',
        upsert: true,
      });

    if (uploadError) {
      console.error('[vCard] Upload error:', uploadError);
      return { success: false, error: uploadError.message };
    }

    // 5. Insert into vcard_delivery_log
    const { error: logError } = await supabase
      .from('vcard_delivery_log')
      .insert({
        client_profile_id: clientProfileId,
        agent_name: agentName,
        avatar_url: avatarUrl || null,
        vcard_hash: vcardHash,
        storage_path: storagePath,
        status: 'pending',
        triggered_by: 'config_save',
      });

    if (logError) {
      console.error('[vCard] Delivery log insert error:', logError);
      // Non-fatal — continue with legacy flow
    }

    // 6. Insert into pending_vcard_sends (backward compat with send-pending-vcards)
    const { error: insertError } = await supabase
      .from('pending_vcard_sends')
      .insert({
        client_profile_id: clientProfileId,
        vcard_storage_path: storagePath,
        phone_number: phoneNumber,
        status: 'pending',
      });

    if (insertError) {
      console.error('[vCard] Insert error:', insertError);
      return { success: false, error: insertError.message };
    }

    console.log('[vCard] Generated and queued for delivery:', storagePath);

    // 7. Immediately invoke send-pending-vcards for instant delivery
    try {
      const { data: sendResult, error: sendError } = await supabase.functions.invoke('send-pending-vcards');
      
      if (sendError) {
        console.warn('[vCard] Immediate send invocation failed (will retry via cron):', sendError);
      } else {
        console.log('[vCard] Immediate send result:', sendResult);
        
        // Update delivery log based on result
        const sent = sendResult?.results?.some((r: { success: boolean }) => r.success);
        if (sent) {
          await supabase
            .from('vcard_delivery_log')
            .update({ status: 'sent', sent_at: new Date().toISOString() })
            .eq('client_profile_id', clientProfileId)
            .eq('vcard_hash', vcardHash)
            .eq('status', 'pending');
        }
      }
    } catch (invokeErr) {
      console.warn('[vCard] Immediate send invocation error (non-fatal):', invokeErr);
    }

    return { success: true };
  } catch (err) {
    console.error('[vCard] Unexpected error:', err);
    return { success: false, error: String(err) };
  }
}
