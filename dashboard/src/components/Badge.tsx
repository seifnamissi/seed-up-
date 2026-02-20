import '../styles/badge.css';

interface BadgeProps {
  status: string;
  children: React.ReactNode;
}

export const Badge = ({ status, children }: BadgeProps) => {
  return <span className={`badge badge--${status.toLowerCase()}`}>{children}</span>;
};
