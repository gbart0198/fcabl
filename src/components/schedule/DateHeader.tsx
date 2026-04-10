import { Component } from 'solid-js';
import { formatGameDate } from '../../utils/schedule';

interface DateHeaderProps {
    date: string;
    isOpen: boolean;
    gameCount: number;
    onClick: () => void;
}

const DateHeader: Component<DateHeaderProps> = (props) => {
    return (
        <button
            onClick={props.onClick}
            class="w-full"
            style="display: flex; align-items: center; justify-content: space-between; padding: 0.9rem 1.25rem; cursor: pointer; transition: background 0.15s ease; background: transparent; border: none; outline: none;"
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(212,185,63,0.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <h2
                    style="font-family: 'DM Sans', sans-serif; font-size: 1.05rem; font-weight: 600; letter-spacing: 0.01em; color: #ffffff; line-height: 1;"
                >
                    {formatGameDate(props.date)}
                </h2>
                <span style="font-family: 'DM Sans', sans-serif; font-size: 0.72rem; font-weight: 500; letter-spacing: 0.02em; color: rgba(255,255,255,0.4); background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 0.15rem 0.55rem;">
                    {props.gameCount} {props.gameCount === 1 ? 'game' : 'games'}
                </span>
            </div>
            <svg
                style={`width: 1rem; height: 1rem; color: rgba(255,255,255,0.4); flex-shrink: 0; transition: transform 0.2s ease; transform: rotate(${props.isOpen ? '0deg' : '-90deg'});`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" />
            </svg>
        </button>
    );
};

export default DateHeader;
