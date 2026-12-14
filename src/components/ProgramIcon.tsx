import {
  Binary,
  BrainCircuit,
  Code2,
  Cpu,
  Landmark,
  LineChart,
  Network,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ProgramIconProps = {
  programId: string;
  className?: string;
};

export function ProgramIcon({ programId, className }: ProgramIconProps) {
  const classNames = cn(className);

  switch (programId) {
    case "software-engineering":
      return <Code2 className={classNames} />;
    case "computer-science":
      return <BrainCircuit className={classNames} />;
    case "cybersecurity":
      return <ShieldCheck className={classNames} />;
    case "information-systems":
      return <Network className={classNames} />;
    case "computer-engineering":
      return <Cpu className={classNames} />;
    case "economic-cybernetics":
      return <LineChart className={classNames} />;
    case "digital-economy":
      return <Landmark className={classNames} />;
    default:
      return <Binary className={classNames} />;
  }
}
