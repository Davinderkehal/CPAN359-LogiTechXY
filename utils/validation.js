const PROVINCES = [
    "AB", "BC", "MB", "NB", "NL", "NS", "NT",
    "NU", "ON", "PE", "QC", "SK", "YT"
];

const IN_PROGRESS_STATUSES = [
    "Pending",
    "Assigned",
    "Picked Up",
    "In Transit"
];

const ACTIVE_STATUSES = ["Assigned", "Picked Up", "In Transit"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PHONE_PATTERN = /^[0-9+().\s-]{7,20}$/;

const POSTAL_CODE_PATTERN = /^([A-Z]\d[A-Z])[\s-]?(\d[A-Z]\d)$/;

function isValidId(value) {
    return typeof value === "string" &&
        /^[a-f\d]{24}$/i.test(value);
}

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function searchPattern(value) {
    if (typeof value !== "string" || !value.trim()) {
        return null;
    }

    return new RegExp(escapeRegex(value.trim().slice(0, 100)), "i");
}

function exactNamePattern(value) {
    return new RegExp(`^${escapeRegex(value)}$`, "i");
}

function activeFilter(value) {
    if (value === undefined || value === "" || value === "active") {
        return { isActive: true };
    }

    if (value === "inactive") {
        return { isActive: false };
    }

    if (value === "all") {
        return {};
    }

    return null;
}

function readText(body, field, options, errors) {
    const raw = body[field];

    if (raw !== undefined && raw !== null && typeof raw !== "string") {
        errors.push(`${options.label} must be text.`);
        return "";
    }

    const value = typeof raw === "string" ? raw.trim() : "";

    if (options.required && !value) {
        errors.push(`${options.label} is required.`);
    } else if (value.length > options.max) {
        errors.push(
            `${options.label} must be ${options.max} characters or fewer.`
        );
    }

    return value;
}

function readEmail(body, field, errors) {
    const value = readText(
        body,
        field,
        { label: "Email", max: 254 },
        errors
    ).toLowerCase();

    if (value && !EMAIL_PATTERN.test(value)) {
        errors.push("Enter a valid email address.");
    }

    return value;
}

function readPhone(body, field, errors) {
    const value = readText(
        body,
        field,
        { label: "Phone", max: 20 },
        errors
    );

    if (value && !PHONE_PATTERN.test(value)) {
        errors.push("Enter a valid phone number.");
    }

    return value;
}

function readProvince(body, field, required, errors) {
    const value = readText(
        body,
        field,
        { label: "Province", max: 2, required },
        errors
    ).toUpperCase();

    if (value && !PROVINCES.includes(value)) {
        errors.push("Select a valid province.");
    }

    return value;
}

function readPostalCode(body, field, required, errors) {
    const value = readText(
        body,
        field,
        { label: "Postal code", max: 7, required },
        errors
    ).toUpperCase();

    if (!value) {
        return value;
    }

    const match = value.match(POSTAL_CODE_PATTERN);

    if (!match) {
        errors.push("Enter a postal code like A1A 1A1.");
        return value;
    }

    return `${match[1]} ${match[2]}`;
}

function validationResponse(res, errors) {
    return res.status(400).json({
        message: errors.join(" "),
        errors
    });
}

module.exports = {
    PROVINCES,
    IN_PROGRESS_STATUSES,
    ACTIVE_STATUSES,
    isValidId,
    escapeRegex,
    searchPattern,
    exactNamePattern,
    activeFilter,
    readText,
    readEmail,
    readPhone,
    readProvince,
    readPostalCode,
    validationResponse
};
