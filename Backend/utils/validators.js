// Shared validation helpers

// Verhoeff checksum tables (used by UIDAI for Aadhaar numbers)
const verhoeffD = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const verhoeffP = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

function validateAadhar(aadhar) {
  const num = String(aadhar || "").replace(/\s/g, "");
  if (!/^\d{12}$/.test(num)) return false;
  let c = 0;
  const digits = num.split("").map(Number).reverse();
  for (let i = 0; i < digits.length; i++) {
    c = verhoeffD[c][verhoeffP[i % 8][digits[i]]];
  }
  return c === 0;
}

// Indian DL format: 2 state letters + 13 digits (RTO code, year, serial)
function validateLicense(license) {
  const dl = String(license || "").replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{2}\d{13}$/.test(dl);
}

// Escape user input before using it inside a RegExp
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const isValidObjectId = (value) => /^[a-f\d]{24}$/i.test(String(value || ""));

module.exports = {
  validateAadhar,
  validateLicense,
  escapeRegex,
  isValidObjectId,
};
