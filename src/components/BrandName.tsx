import BrandText from "@/components/BrandText";

interface BrandNameProps {
  className?: string;
  myColor?: string;
}

const BrandName = ({ className = "", myColor }: BrandNameProps) => {
  return <BrandText className={className} myColor={myColor} />;
};

export default BrandName;
