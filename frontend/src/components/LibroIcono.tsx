interface LibroIconoProps {
  variante?: 'abierto' | 'apilados';
  size?: number;
  className?: string;
}

export const LibroIcono = ({
  variante = 'abierto',
  size = 20,
  className,
}: LibroIconoProps) => {
  if (variante === 'apilados') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="3"
          y="4"
          width="5"
          height="16"
          rx="1"
          fill="#8B6914"
          stroke="#5C3D1E"
          strokeWidth="1.6"
        />
        <line x1="4.5" y1="7.5" x2="6.5" y2="7.5" stroke="#FDF6E3" strokeWidth="1.2" strokeLinecap="round" />
        <rect
          x="9"
          y="3"
          width="5"
          height="17"
          rx="1"
          fill="#D4A76A"
          stroke="#5C3D1E"
          strokeWidth="1.6"
        />
        <line x1="10.5" y1="6.5" x2="12.5" y2="6.5" stroke="#5C3D1E" strokeWidth="1.2" strokeLinecap="round" />
        <path
          d="M15 5.5L19.8 4.4C20.3 4.3 20.8 4.6 20.9 5.1L22 18.8C22.1 19.3 21.7 19.8 21.2 19.9L16.4 20.8C15.9 20.9 15.4 20.6 15.3 20.1L14.3 6.5C14.2 6 14.5 5.6 15 5.5Z"
          fill="#A67C37"
          stroke="#5C3D1E"
          strokeWidth="1.6"
        />
        <line x1="16.2" y1="9" x2="18.6" y2="8.5" stroke="#FDF6E3" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2.5 5.5C2.5 4.7 3.1 4.1 3.9 4.2C6.8 4.5 9.8 5.4 12 6.8C14.2 5.4 17.2 4.5 20.1 4.2C20.9 4.1 21.5 4.7 21.5 5.5V17.6C21.5 18.3 21 18.9 20.3 19C17.4 19.3 14.3 20.1 12 21.3C9.7 20.1 6.6 19.3 3.7 19C3 18.9 2.5 18.3 2.5 17.6V5.5Z"
        fill="#8B6914"
        stroke="#5C3D1E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M4.2 5.9C6.8 6.2 9.6 7 12 8.2V19.6C9.6 18.5 6.8 17.8 4.2 17.5V5.9Z"
        fill="#FDF6E3"
        stroke="#5C3D1E"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M19.8 5.9C17.2 6.2 14.4 7 12 8.2V19.6C14.4 18.5 17.2 17.8 19.8 17.5V5.9Z"
        fill="#F5E6C8"
        stroke="#5C3D1E"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M6.2 9.4C7.7 9.6 9.1 10 10.2 10.6" stroke="#C9A96E" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M6.2 12.2C7.7 12.4 9.1 12.8 10.2 13.4" stroke="#C9A96E" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M17.8 9.4C16.3 9.6 14.9 10 13.8 10.6" stroke="#8B6914" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M17.8 12.2C16.3 12.4 14.9 12.8 13.8 13.4" stroke="#8B6914" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
};
