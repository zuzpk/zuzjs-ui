"use client";
import parsePhoneNumberFromString, { CountryCode } from "libphonenumber-js";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Countries from "../../funs/countries";
import { Variant } from "../../types";
import Flex from "../Flex";
import Input from "../Input";
import Select from "../Select";
import { Option } from "../Select/types";
import { PhoneInputProps } from "./types";

const PhoneInput = ({
    ref,
    value,
    variant,
    as,
    hideCountryName = false,
    placeholder,
    onChange,
    ...props
} : PhoneInputProps) => {
    // Default to Pakistan (PK) or whatever your primary demographic is
    const [country, setCountry] = useState<CountryCode>((value?.countryCode || "PK").toUpperCase() as CountryCode);
    const [phoneNumber, setPhoneNumber] = useState<string>(value?.rawInput || "");

    useEffect(() => {
        if (value?.countryCode) {
            const nextCountry = value.countryCode.toUpperCase() as CountryCode;
            setCountry((prev) => (prev === nextCountry ? prev : nextCountry));
        }
        if (value?.rawInput !== undefined) {
            setPhoneNumber((prev) => (prev === value.rawInput ? prev : value.rawInput));
        }
    }, [value?.countryCode, value?.rawInput]);

    const activeCountryData = useMemo(
        () => Countries.find(c => c.code === country),
        [country]
    );

    const countryOptions = useMemo(
        () => Countries.map((c) => ({ 
            label: hideCountryName === true ? c.dialCode : `${c.name} (${c.dialCode})`, 
            value: c.code.toLowerCase() 
        })),
        [hideCountryName]
    );

    const emitChange = useCallback((nextNumber: string, nextCountry: CountryCode) => {
        if (!onChange) return;
        const parsed = parsePhoneNumberFromString(nextNumber, nextCountry);
        const isValid = parsed ? parsed.isValid() : false;
        // Meta formats demand string digits without leading plus signs or layout spaces
        const metaFormat = parsed ? parsed.number.replace("+", "") : "";

        onChange({
            rawInput: nextNumber,
            countryCode: nextCountry,
            isValid,
            metaFormat
        });
    }, [onChange]);

    const handleCountryChange = useCallback((val: Option) => {
        const nextCountry = String(val.value).toUpperCase() as CountryCode;
        setCountry(nextCountry);
        emitChange(phoneNumber, nextCountry);
    }, [emitChange, phoneNumber]);

    const handleNumberChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const nextNumber = e.target.value;
        setPhoneNumber(nextNumber);
        emitChange(nextNumber, country);
    }, [emitChange, country]);

    return (
        <Flex as={`--phone-input --${variant ?? Variant.Medium} ${as ?? ``}`} aic gap={2}>
            <Select
                expanded 
                search
                selected={country.toLowerCase()}
                onChange={handleCountryChange as any}
                options={countryOptions} 
                variant={variant}
            />

            <Input 
                {...props}
                variant={variant}
                ref={ref}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phoneNumber}
                onChange={handleNumberChange}
                placeholder={ placeholder ? placeholder : activeCountryData ? `e.g. ${activeCountryData.dialCode} 300 1234567` : "0300 1234567"} 
            />
        </Flex>
    );
}

export default PhoneInput;