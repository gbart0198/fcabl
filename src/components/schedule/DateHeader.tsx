import { Component } from "solid-js";
import { formatGameDate } from "../../utils/schedule";

interface DateHeaderProps {
  date: string;
}

const DateHeader: Component<DateHeaderProps> = (props) => {
  return (
    <div class="sticky top-0 z-10 bg-primary border-b border-primary-light py-3 px-4 -mx-4 sm:mx-0 sm:rounded-lg sm:border">
      <h2 class="text-lg font-semibold text-white">
        {formatGameDate(props.date)}
      </h2>
    </div>
  );
};

export default DateHeader;
