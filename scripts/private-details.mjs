// What private contact and pay details look like. The rules describe the shape only: never write a real
// number, address or sum into this public file.
export const privateDetails = [
  ['a phone number', /(?<![\w.])(?:(?:\+|00)\d{2}[\d\s()-]{8,16}\d|0\d{2,4}\s?\d{3}\s?\d{3,4}|1[3-9]\d{9})(?![\w.])/],
  ['a UK postcode', /(?<![\w/#-])[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}(?![\w-])/],
  ['an e-mail address other than the public one', /(?<![\w.+-])(?!sgyliu@gmail\.com)[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ['a sum of pay', /\d[\d,.]*\s*k?\s*(?:元|RMB|CNY)(?!\w)|\d+\s*薪|[£€$]\s?\d{2,3}(?:,\d{3}|k)(?!\w)/i],
];
