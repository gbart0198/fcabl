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
            type="button"
            onClick={props.onClick}
            class="date-header"
            aria-expanded={props.isOpen}
        >
            <div class="date-header-left">
                <h2>{formatGameDate(props.date)}</h2>
                <span class="chip chip-neutral">
                    {props.gameCount} {props.gameCount === 1 ? 'game' : 'games'}
                </span>
            </div>
            <svg
                class="date-header-chevron"
                style={{ transform: props.isOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                <path d="m6 9 6 6 6-6" />
            </svg>
        </button>
    );
};

export default DateHeader;
