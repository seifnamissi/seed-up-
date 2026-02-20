import '../styles/card.css';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card = ({ children, className, onClick }: CardProps) => {
  return (
    <div className={`card ${className || ''}`} onClick={onClick}>
      {children}
    </div>
  );
};
