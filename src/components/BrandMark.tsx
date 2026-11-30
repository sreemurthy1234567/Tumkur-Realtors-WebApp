interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-9 h-9' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper Magenta Faceted Wing */}
      <polygon points="18,10 34,15 18,22" fill="#AC2A5E" />
      <polygon points="34,15 50,20 34,27" fill="#C93772" />
      <polygon points="18,22 34,15 34,27" fill="#921D4C" />
      <polygon points="50,20 58,25 46,32" fill="#B31B54" />
      <polygon points="34,27 50,20 46,32" fill="#D43B77" />
      <polygon points="46,32 58,25 58,39 46,32" fill="#AC2A5E" />
      <polygon points="34,37 46,32 58,39 46,44" fill="#921D4C" />
      <polygon points="34,27 46,32 34,37" fill="#C93772" />

      {/* Lower Amber Faceted Wing */}
      <polygon points="6,25 18,22 18,34" fill="#F59E0B" />
      <polygon points="18,22 34,27 18,34" fill="#FC8127" />
      <polygon points="6,25 18,34 6,39" fill="#F37A1F" />
      <polygon points="6,39 18,34 18,46" fill="#F59E0B" />
      <polygon points="18,34 34,37 18,46" fill="#FC8127" />
      <polygon points="18,46 34,37 34,49" fill="#F37A1F" />
      <polygon points="34,37 46,44 34,49" fill="#F59E0B" />
      <polygon points="34,49 46,44 46,54" fill="#E67E00" />
    </svg>
  );
}
