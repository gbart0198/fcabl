import { onMount, onCleanup } from 'solid-js';
import intlTelInput from 'intl-tel-input';

interface PhoneInputProps {
    value?: string;
    onValue: (e164: string, isValid: boolean) => void;
    class?: string;
    placeholder?: string;
    required?: boolean;
}

/**
 * Phone number input with country dial-code picker.
 * Calls onValue with the E.164 formatted number and a validity flag
 * whenever the input changes.
 */
export default function PhoneInput(props: PhoneInputProps) {
    let inputRef: HTMLInputElement | undefined;
    let iti: ReturnType<typeof intlTelInput> | undefined;

    onMount(() => {
        if (!inputRef) return;
        console.log(props.value)

        iti = intlTelInput(inputRef, {
            initialCountry: 'us',
            loadUtils: () => import('intl-tel-input/utils'),
            strictMode: true,
        });

        const notify = () => {
            if (!iti) return;
            const number = iti.getNumber(); // E.164 string
            const valid = iti.isValidNumber() === true;
            props.onValue(number, valid);
        };

        inputRef.addEventListener('input', notify);
        inputRef.addEventListener('countrychange', notify);
    });

    onCleanup(() => {
        iti?.destroy();
    });

    const formattedNumberForDisplay = (phoneNumber: string) => {
        // remove county code for display
        if (!iti) return phoneNumber;
        const countryData = iti.getSelectedCountryData();
        const dialCode = countryData.dialCode;
        if (phoneNumber.startsWith('+' + dialCode)) {
            return phoneNumber.slice(dialCode.length + 1);
        }
        return phoneNumber;
    }

    return (
        <input
            ref={inputRef}
            type="tel"
            class={props.class}
            placeholder={props.placeholder ?? 'Phone number'}
            required={props.required}
            value={formattedNumberForDisplay(props.value ?? '')}
        />
    );
}
