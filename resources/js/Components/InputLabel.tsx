import { LabelHTMLAttributes } from 'react';

export default function InputLabel({
    value,
    required = false,
    className = '',
    children,
    ...props
}: LabelHTMLAttributes<HTMLLabelElement> & {
    value?: string;
    required?: boolean;
}) {
    return (
        <label
            {...props}
            className={`block text-sm font-medium text-primary ` + className}
        >
            {value ? value : children}
            {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
    );
}
