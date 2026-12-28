// Company details supplied by the operator in the reference quotation.
const quotationCompany = {
  name: 'PRIMEDRIVE4U',
  address:
    'Chennai: #5, 3rd Avenue, Besant Nagar, Chennai - 600090\nBengaluru: FF-B and SF-B, Shiva Enclave, No. 11, Naidu Layout, Sanjaynagar, Bengaluru - 560 094\nTiruchirapalli: 30-A, First Floor, Mannarpuram ByPass, Tiruchirapalli - 620020',
  registration:
    'GST: 33AAFCT1850R1ZY | CIN: U52390TN2014PTC098379 | PAN: AAFCT1850R',
  bankingDetails:
    'Name of the Account : CHAKRA ASSOCIATES\nAccount Number : 919020083722122\nBank : Axis Bank\nBranch : R. A. Puram\nIFSC Code : UTIB0000676\nAccount Type : Current',
};

export const DEFAULT_QUOTATION_SETTINGS = {
  issuerName: quotationCompany.name,
  issuerAddress: quotationCompany.address,
  issuerContact: '',
  bankingDetails: quotationCompany.bankingDetails,
  companyRegistration: quotationCompany.registration,
  terms:
    'Prices are subject to the stated validity. Availability and delivery will be confirmed by our team. This quotation does not reserve a vehicle.',
  validForDays: 7,
};
