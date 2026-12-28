import React from 'react';
import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Code2,
  Compass,
  Cpu,
  Database,
  Dumbbell,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Music,
  Palette,
  Rocket,
  Scale,
  Shield,
  Stethoscope,
  Zap,
} from 'lucide-react';
import type { SubjectIconName } from '../../types/models';

const ICON_MAP: Record<SubjectIconName, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  BookOpen,
  Code2,
  Cpu,
  FlaskConical,
  Calculator,
  Atom,
  Globe,
  Languages,
  Landmark,
  Music,
  Palette,
  Dumbbell,
  Brain,
  Rocket,
  Database,
  Shield,
  Scale,
  Stethoscope,
  Compass,
  Zap,
};

interface SubjectIconProps {
  name: SubjectIconName;
  className?: string;
  style?: React.CSSProperties;
}

export const SubjectIcon: React.FC<SubjectIconProps> = ({ name, className = 'h-5 w-5', style }) => {
  const Icon = ICON_MAP[name] ?? BookOpen;
  return <Icon className={className} style={style} />;
};
