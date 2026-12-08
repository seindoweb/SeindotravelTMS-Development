import { triggerFlashMessage } from '@/Components/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SelectOption, { SelectOptionProps } from '@/Components/SelectOption';
import TextInput from '@/Components/TextInput';
import { flightMicroserviceApi } from '@/libs/http/mikroserviceApi';
import { router } from '@inertiajs/react';
import {
    AlertCircle,
    Globe,
    Hash,
    MapPin,
    Plane,
} from 'lucide-react';
import React, { useState } from 'react';
import { AirportItem } from './ListAirportTable';

type AirportFormProps = {
    mode: 'create' | 'edit';
    airport?: AirportItem;
};

type AirportFormState = {
    ident: string;
    type: string;
    name: string;
    latitude: string;
    longitude: string;
    elevationFt: string;
    continent: string;
    isoCountry: string;
    isoRegion: string;
    municipality: string;
    scheduledService: string;
    icaoCode: string;
    iataCode: string;
    gpsCode: string;
    localCode: string;
    homeLink: string;
    wikipediaLink: string;
    keywords: string;
};

const AIRPORT_TYPES: SelectOptionProps[] = [
    { id: 'large_airport', name: 'Large Airport' },
    { id: 'medium_airport', name: 'Medium Airport' },
    { id: 'small_airport', name: 'Small Airport' },
    { id: 'heliport', name: 'Heliport' },
    { id: 'seaplane_base', name: 'Seaplane Base' },
    { id: 'closed', name: 'Closed' },
];

const SCHEDULED_SERVICE_OPTIONS: SelectOptionProps[] = [
    { id: 'yes', name: 'Yes' },
    { id: 'no', name: 'No' },
];

export default function AirportForm({ mode, airport }: AirportFormProps) {
    const isEdit = mode === 'edit';

    const [form, setForm] = useState<AirportFormState>({
        ident: airport?.ident ?? '',
        type: airport?.type ?? 'large_airport',
        name: airport?.name ?? '',
        latitude:
            airport?.latitude !== undefined && airport?.latitude !== null
                ? String(airport.latitude)
                : '',
        longitude:
            airport?.longitude !== undefined && airport?.longitude !== null
                ? String(airport.longitude)
                : '',
        elevationFt:
            airport?.elevationFt !== undefined && airport?.elevationFt !== null
                ? String(airport.elevationFt)
                : '0',
        continent: airport?.continent ?? '',
        isoCountry: airport?.isoCountry ?? '',
        isoRegion: airport?.isoRegion ?? '',
        municipality: airport?.municipality ?? '',
        scheduledService: airport?.scheduledService ?? 'yes',
        icaoCode: airport?.icaoCode ?? '',
        iataCode: airport?.iataCode ?? '',
        gpsCode: airport?.gpsCode ?? '',
        localCode: airport?.localCode ?? '',
        homeLink: airport?.homeLink ?? '',
        wikipediaLink: airport?.wikipediaLink ?? '',
        keywords: airport?.keywords ?? '',
    });

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [apiError, setApiError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (field: keyof AirportFormState, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (fieldErrors[field]) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validateForm = (): boolean => {
        const errs: Record<string, string> = {};

        if (!form.ident.trim()) errs.ident = 'Ident is required.';
        if (!form.type.trim()) errs.type = 'Airport type is required.';
        if (!form.name.trim()) errs.name = 'Airport name is required.';
        if (form.latitude.trim() === '' || isNaN(Number(form.latitude))) {
            errs.latitude = 'Valid latitude is required.';
        }
        if (form.longitude.trim() === '' || isNaN(Number(form.longitude))) {
            errs.longitude = 'Valid longitude is required.';
        }
        if (
            form.elevationFt.trim() !== '' &&
            isNaN(Number(form.elevationFt))
        ) {
            errs.elevationFt = 'Elevation must be a valid number.';
        }
        if (!form.continent.trim()) errs.continent = 'Continent is required.';
        if (!form.isoCountry.trim())
            errs.isoCountry = 'ISO Country is required.';
        if (!form.municipality.trim())
            errs.municipality = 'Municipality is required.';

        setFieldErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setApiError(null);

        if (!validateForm()) {
            triggerFlashMessage(
                'error',
                'Please complete all required fields.',
            );
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        const payload = {
            ident: form.ident.trim(),
            type: form.type.trim(),
            name: form.name.trim(),
            latitude: Number(form.latitude),
            longitude: Number(form.longitude),
            elevationFt:
                form.elevationFt.trim() !== ''
                    ? Number(form.elevationFt)
                    : 0,
            continent: form.continent.trim(),
            isoCountry: form.isoCountry.trim(),
            isoRegion: form.isoRegion.trim() || null,
            municipality: form.municipality.trim(),
            scheduledService: form.scheduledService || 'no',
            icaoCode: form.icaoCode.trim() || null,
            iataCode: form.iataCode.trim() || null,
            gpsCode: form.gpsCode.trim() || null,
            localCode: form.localCode.trim() || null,
            homeLink: form.homeLink.trim() || null,
            wikipediaLink: form.wikipediaLink.trim() || null,
            keywords: form.keywords.trim() || null,
        };

        setSubmitting(true);
        try {
            if (isEdit && airport) {
                await flightMicroserviceApi.post('/airport-data/change', {
                    key: airport.key,
                    version: airport.version || 'v2026',
                    ...payload,
                });
                try {
                    sessionStorage.removeItem('selected_airport_edit');
                } catch {
                    // Ignore storage errors
                }
                triggerFlashMessage('success', 'Airport updated successfully!');
            } else {
                await flightMicroserviceApi.post('/airport-data/store', payload);
                triggerFlashMessage('success', 'Airport created successfully!');
            }
            router.visit(route('flight.airports.index'));
        } catch (err: any) {
            console.error('Failed to save airport:', err);
            const resData = err?.response?.data;
            const rawErrors = resData?.data?.errors || resData?.errors;

            if (rawErrors && typeof rawErrors === 'object') {
                const mapped: Record<string, string> = {};
                Object.entries(rawErrors).forEach(([k, v]) => {
                    mapped[k] = Array.isArray(v) ? String(v[0]) : String(v);
                });
                setFieldErrors((prev) => ({ ...prev, ...mapped }));
            }

            const errMessage =
                resData?.meta?.message ||
                resData?.message ||
                err?.message ||
                'Failed to save airport data. Please check your input.';
            setApiError(errMessage);
            triggerFlashMessage('error', errMessage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mt-6 mx-auto space-y-4">
            <div className="p-6 sm:p-8 bg-white border-[#E2E8F0] shadow-sm rounded-2xl border">
                <div className="pb-5 mb-6 border-[#F1F5F9] border-b">
                    <h2 className="text-xl font-bold text-primary">
                        {isEdit ? 'Edit Airport' : 'Add New Airport'}
                    </h2>
                    <p className="text-xs text-quaternary mt-1">
                        {isEdit
                            ? 'Update airport master record in flight service.'
                            : 'Register a new airport entry into the flight microservice database.'}
                    </p>
                </div>

                {apiError && (
                    <div className="mb-6 p-4 rounded-xl bg-rose-50 border-rose-200 text-rose-800 text-xs gap-2.5 flex items-start border">
                        <AlertCircle
                            size={16}
                            className="text-rose-600 mt-0.5 shrink-0"
                        />
                        <div>
                            <p className="font-bold">Submission Failed</p>
                            <p className="mt-0.5">{apiError}</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="space-y-4">
                        <div className="gap-2 pb-2 border-slate-100 flex items-center border-b">
                            <Plane size={15} className="text-primary" />
                            <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                                Basic Information
                            </h3>
                        </div>

                        <div className="sm:grid-cols-2 gap-4 grid grid-cols-1">
                            <div className="sm:col-span-2">
                                <InputLabel
                                    htmlFor="name"
                                    value="Airport Name"
                                    required
                                />
                                <TextInput
                                    id="name"
                                    type="text"
                                    value={form.name}
                                    onChange={(e) =>
                                        handleChange('name', e.target.value)
                                    }
                                    placeholder="e.g. Kualanamu International Airport"
                                    className="mt-1 block w-full"
                                />
                                <InputError
                                    message={fieldErrors.name}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel value="Airport Type" required />
                                <SelectOption
                                    options={AIRPORT_TYPES}
                                    className="mt-1 block w-full"
                                    value={
                                        AIRPORT_TYPES.find(
                                            (opt) => opt.id === form.type,
                                        ) ?? AIRPORT_TYPES[0]
                                    }
                                    onChange={(opt) =>
                                        handleChange('type', String(opt.id))
                                    }
                                />
                                <InputError
                                    message={fieldErrors.type}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    value="Scheduled Service"
                                    required
                                />
                                <SelectOption
                                    options={SCHEDULED_SERVICE_OPTIONS}
                                    className="mt-1 block w-full"
                                    value={
                                        SCHEDULED_SERVICE_OPTIONS.find(
                                            (opt) =>
                                                opt.id ===
                                                form.scheduledService,
                                        ) ?? SCHEDULED_SERVICE_OPTIONS[0]
                                    }
                                    onChange={(opt) =>
                                        handleChange(
                                            'scheduledService',
                                            String(opt.id),
                                        )
                                    }
                                />
                                <InputError
                                    message={fieldErrors.scheduledService}
                                    className="mt-1"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <InputLabel
                                    htmlFor="keywords"
                                    value="Keywords (Optional)"
                                />
                                <TextInput
                                    id="keywords"
                                    type="text"
                                    value={form.keywords}
                                    onChange={(e) =>
                                        handleChange('keywords', e.target.value)
                                    }
                                    placeholder="e.g. Medan, Polonia, KNO"
                                    className="mt-1 block w-full"
                                />
                                <InputError
                                    message={fieldErrors.keywords}
                                    className="mt-1"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="gap-2 pb-2 border-slate-100 flex items-center border-b">
                            <Hash size={15} className="text-primary" />
                            <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                                Identifiers & Codes
                            </h3>
                        </div>

                        <div className="sm:grid-cols-3 gap-4 grid grid-cols-1">
                            <div>
                                <InputLabel
                                    htmlFor="ident"
                                    value="Ident"
                                    required
                                />
                                <TextInput
                                    id="ident"
                                    type="text"
                                    value={form.ident}
                                    onChange={(e) =>
                                        handleChange(
                                            'ident',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. WIMM"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.ident}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="iataCode"
                                    value="IATA Code"
                                />
                                <TextInput
                                    id="iataCode"
                                    type="text"
                                    value={form.iataCode}
                                    onChange={(e) =>
                                        handleChange(
                                            'iataCode',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. KNO"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.iataCode}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="icaoCode"
                                    value="ICAO Code"
                                />
                                <TextInput
                                    id="icaoCode"
                                    type="text"
                                    value={form.icaoCode}
                                    onChange={(e) =>
                                        handleChange(
                                            'icaoCode',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. WIMM"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.icaoCode}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="gpsCode"
                                    value="GPS Code"
                                />
                                <TextInput
                                    id="gpsCode"
                                    type="text"
                                    value={form.gpsCode}
                                    onChange={(e) =>
                                        handleChange(
                                            'gpsCode',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. WIMM"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.gpsCode}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="localCode"
                                    value="Local Code (Optional)"
                                />
                                <TextInput
                                    id="localCode"
                                    type="text"
                                    value={form.localCode}
                                    onChange={(e) =>
                                        handleChange(
                                            'localCode',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Leave blank if none"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.localCode}
                                    className="mt-1"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="gap-2 pb-2 border-slate-100 flex items-center border-b">
                            <MapPin size={15} className="text-primary" />
                            <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                                Location & Coordinates
                            </h3>
                        </div>

                        <div className="sm:grid-cols-3 gap-4 grid grid-cols-1">
                            <div>
                                <InputLabel
                                    htmlFor="continent"
                                    value="Continent"
                                    required
                                />
                                <TextInput
                                    id="continent"
                                    type="text"
                                    value={form.continent}
                                    onChange={(e) =>
                                        handleChange(
                                            'continent',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. AS, EU, NA"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.continent}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="isoCountry"
                                    value="ISO Country"
                                    required
                                />
                                <TextInput
                                    id="isoCountry"
                                    type="text"
                                    value={form.isoCountry}
                                    onChange={(e) =>
                                        handleChange(
                                            'isoCountry',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. ID, SG, CN"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.isoCountry}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="isoRegion"
                                    value="ISO Region"
                                />
                                <TextInput
                                    id="isoRegion"
                                    type="text"
                                    value={form.isoRegion}
                                    onChange={(e) =>
                                        handleChange(
                                            'isoRegion',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="e.g. ID-SU"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.isoRegion}
                                    className="mt-1"
                                />
                            </div>

                            <div className="sm:col-span-3">
                                <InputLabel
                                    htmlFor="municipality"
                                    value="Municipality / City"
                                    required
                                />
                                <TextInput
                                    id="municipality"
                                    type="text"
                                    value={form.municipality}
                                    onChange={(e) =>
                                        handleChange(
                                            'municipality',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g. Medan"
                                    className="mt-1 block w-full"
                                />
                                <InputError
                                    message={fieldErrors.municipality}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="latitude"
                                    value="Latitude"
                                    required
                                />
                                <TextInput
                                    id="latitude"
                                    type="number"
                                    step="any"
                                    value={form.latitude}
                                    onChange={(e) =>
                                        handleChange('latitude', e.target.value)
                                    }
                                    placeholder="e.g. 3.637847"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.latitude}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="longitude"
                                    value="Longitude"
                                    required
                                />
                                <TextInput
                                    id="longitude"
                                    type="number"
                                    step="any"
                                    value={form.longitude}
                                    onChange={(e) =>
                                        handleChange(
                                            'longitude',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g. 98.870566"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.longitude}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="elevationFt"
                                    value="Elevation (ft)"
                                />
                                <TextInput
                                    id="elevationFt"
                                    type="number"
                                    step="1"
                                    value={form.elevationFt}
                                    onChange={(e) =>
                                        handleChange(
                                            'elevationFt',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g. 23"
                                    className="mt-1 font-mono block w-full"
                                />
                                <InputError
                                    message={fieldErrors.elevationFt}
                                    className="mt-1"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="gap-2 pb-2 border-slate-100 flex items-center border-b">
                            <Globe size={15} className="text-primary" />
                            <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                                External Links (Optional)
                            </h3>
                        </div>

                        <div className="sm:grid-cols-2 gap-4 grid grid-cols-1">
                            <div>
                                <InputLabel
                                    htmlFor="homeLink"
                                    value="Official Website (Home Link)"
                                />
                                <TextInput
                                    id="homeLink"
                                    type="url"
                                    value={form.homeLink}
                                    onChange={(e) =>
                                        handleChange('homeLink', e.target.value)
                                    }
                                    placeholder="https://example.com/"
                                    className="mt-1 block w-full"
                                />
                                <InputError
                                    message={fieldErrors.homeLink}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <InputLabel
                                    htmlFor="wikipediaLink"
                                    value="Wikipedia Link"
                                />
                                <TextInput
                                    id="wikipediaLink"
                                    type="url"
                                    value={form.wikipediaLink}
                                    onChange={(e) =>
                                        handleChange(
                                            'wikipediaLink',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="https://en.wikipedia.org/wiki/..."
                                    className="mt-1 block w-full"
                                />
                                <InputError
                                    message={fieldErrors.wikipediaLink}
                                    className="mt-1"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-5 border-[#F1F5F9] gap-3 flex items-center justify-end border-t">
                        <button
                            type="button"
                            onClick={() =>
                                router.visit(route('flight.airports.index'))
                            }
                            className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer border transition-colors"
                        >
                            Cancel
                        </button>
                        <PrimaryButton disabled={submitting}>
                            {submitting
                                ? 'Saving...'
                                : isEdit
                                  ? 'Update Airport'
                                  : 'Save Airport'}
                        </PrimaryButton>
                    </div>
                </form>
            </div>
        </div>
    );
}
