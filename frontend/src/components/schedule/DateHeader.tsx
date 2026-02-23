import { Component } from 'solid-js';
import { formatGameDate } from '../../utils/schedule';

interface DateHeaderProps {
    date: string;
    isOpen: boolean;
    onClick: () => void;
}

const DateHeader: Component<DateHeaderProps> = (props) => {
    return (
        <button
            onClick={props.onClick}
            class="w-full sticky top-16 z-10 group"
            style="background: rgba(8,18,34,0.95); border: 1px solid rgba(255,255,255,0.10); border-left: 4px solid #d4b93f; border-radius: 10px; padding: 0.85rem 1.1rem; backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: space-between; cursor: pointer; transition: background 0.15s ease;"
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(212,185,63,0.07)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(8,18,34,0.95)')}
        >
            <div style="display: flex; align-items: baseline; gap: 0.75rem;">
                <h2
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.25rem; font-weight: 700; letter-spacing: 0.10em; text-transform: uppercase; color: #d4b93f; line-height: 1;"
                >
                    {formatGameDate(props.date)}
                </h2>
            </div>
            <svg
                style={`width: 1.1rem; height: 1.1rem; color: rgba(212,185,63,0.6); flex-shrink: 0; transition: transform 0.2s ease; transform: rotate(${props.isOpen ? '0deg' : '-90deg'});`}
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
