import React from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { buttonClass, type ButtonVariant } from './styles';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: LucideIcon;
  /** Shows that the action runs, and blocks a second click. */
  busy?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  icon,
  busy = false,
  type = 'button',
  disabled,
  className = '',
  children,
  ...props
}) => {
  const Icon = busy ? Loader2 : icon;
  return (
    <button {...props} type={type} disabled={disabled || busy} className={`${buttonClass(variant)} ${className}`}>
      {Icon && <Icon className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />}
      {children}
    </button>
  );
};

export default Button;
