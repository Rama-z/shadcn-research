import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type TAvatar = {
  value: string;
  color: string; // example: #172554
};

export default function OptionsIcon({ value, color }: TAvatar) {
  return (
    <Avatar className="h-5 w-5">
      <AvatarFallback className="text-[8px] text-white" style={{ backgroundColor: color }}>
        {value}
      </AvatarFallback>
    </Avatar>
  );
}
