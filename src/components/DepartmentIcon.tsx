import {
  Binary,
  BrainCircuit,
  Code2,
  Landmark,
  Network,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type DepartmentIconProps = {
  departmentId: string;
  className?: string;
};

export function DepartmentIcon({
  departmentId,
  className,
}: DepartmentIconProps) {
  const classNames = cn(className);

  switch (departmentId) {
    case "software-engineering":
      return <Code2 className={classNames} />;
    case "computer-science":
      return <BrainCircuit className={classNames} />;
    case "computer-systems-networks-cybersecurity":
      return <ShieldCheck className={classNames} />;
    case "information-systems":
      return <Network className={classNames} />;
    case "economic-cybernetics":
      return <Landmark className={classNames} />;
    default:
      return <Binary className={classNames} />;
  }
}
