import React from 'react';
import { Stage1ToolId, Stage2ToolId } from '../game/types';

export function Stage1ToolIcon({ id }: { id: Stage1ToolId }) {
  switch (id) {
    case 'finger':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="7" height="16" rx="3.5" transform="rotate(-14 6 10)" fill="#F3C6AE" stroke="#A66C54" strokeWidth="1.4" />
          <rect x="19" y="8.5" width="7" height="16" rx="3.5" transform="rotate(14 19 8.5)" fill="#F3C6AE" stroke="#A66C54" strokeWidth="1.4" />
          <circle cx="16" cy="9" r="2.2" fill="#E27D6D" />
        </svg>
      );
    case 'loop':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <circle cx="10.5" cy="11.5" r="5" stroke="#5A6673" strokeWidth="2.2" fill="#F8FAFC" />
          <path d="M14.2 15.2L26 27" stroke="#6B7785" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M14.2 15.2L26 27" stroke="#E2E8F0" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'lancet':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <path d="M8 9L24 22L21 25L8 9Z" fill="#DCE3EA" stroke="#5E6B78" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M8 9L26 17L24 20L8 9Z" fill="#EDF2F7" stroke="#5E6B78" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="7" cy="8.5" r="2" fill="#C86D5E" opacity="0.7" />
        </svg>
      );
    case 'vacuum':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <circle cx="10" cy="11" r="5.5" fill="#E6F4F0" stroke="#4D8B76" strokeWidth="1.8" />
          <path d="M14.5 14.5L25 25" stroke="#7A948D" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M14.5 14.5L25 25" stroke="#F0FAF7" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="10" cy="11" r="2" fill="#4D8B76" opacity="0.45" />
        </svg>
      );
    case 'patch':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="10" fill="#FFFDF8" stroke="#6E9F8B" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="16" cy="16" r="5" fill="#EDE5D5" />
          <path d="M11 10.5A7 7 0 0 1 20 9.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'tissue':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="6" y="8" width="20" height="16" rx="4.5" transform="rotate(-8 16 16)" fill="#FFFFFF" stroke="#B5A69D" strokeWidth="1.5" />
          <path d="M10 13.5H21M9.5 17H22M11 20.5H20.5" stroke="#D8CEC7" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function Stage2ToolIcon({ id }: { id: Stage2ToolId }) {
  switch (id) {
    case 'lotion':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="10" y="11" width="12" height="16" rx="3.5" fill="#F8F4F0" stroke="#9C8D84" strokeWidth="1.4" />
          <rect x="11" y="15.5" width="10" height="7" fill="#6E9F8B" />
          <path d="M13 11V7.5C13 6.7 13.7 6 14.5 6H17.5C18.3 6 19 6.7 19 7.5V11" fill="#FFFFFF" stroke="#9C8D84" strokeWidth="1.3" />
          <circle cx="16" cy="3.5" r="2" fill="#FFFFFF" stroke="#C4B6AE" strokeWidth="1" />
        </svg>
      );
    case 'spatula':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="8" y="6" width="12" height="14" rx="4" transform="rotate(28 14 13)" fill="#7EB39E" stroke="#4B7D6A" strokeWidth="1.4" />
          <path d="M17.5 18.5L24.5 27" stroke="#C2ADA0" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'roller':
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <rect x="6" y="7" width="15" height="7" rx="3" transform="rotate(-24 13.5 10.5)" fill="#529478" stroke="#366B55" strokeWidth="1.4" />
          <path d="M16 14L19 20L23.5 27" stroke="#C9907A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
