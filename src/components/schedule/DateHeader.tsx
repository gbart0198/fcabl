import { Component } from 'solid-js';
import { formatGameDate } from '../../utils/schedule';

interface DateHeaderProps {
  date: string;
}

const DateHeader: Component<DateHeaderProps> = (props) => {
  return (
    <div class="sticky top-0 z-10 bg-gray-100 border-b border-gray-200 py-3 px-4 -mx-4 sm:mx-0 sm:rounded-lg sm:border">
      <h2 class="text-lg font-semibold text-primary">
        {formatGameDate(props.date)}
      </h2>
    </div>
  );
};

export default DateHeader;
