export type Brand = {
  id: string;
  name: string;
  officialDomains: string[];
  keywords: string[];
  shortKeywords: string[];
};

export const MALAYSIAN_BRANDS: Brand[] = [
  {
    id: "maybank",
    name: "Maybank",
    officialDomains: ["maybank2u.com.my", "maybank.com", "maybank.com.my"],
    keywords: ["maybank2u", "maybank"],
    shortKeywords: [],
  },
  {
    id: "cimb",
    name: "CIMB",
    officialDomains: ["cimbclicks.com.my", "cimb.com.my", "cimb.com"],
    keywords: ["cimbclicks", "cimbclick", "cimb"],
    shortKeywords: [],
  },
  {
    id: "publicbank",
    name: "Public Bank",
    officialDomains: ["pbebank.com", "publicbank.com.my", "publicbankgroup.com"],
    keywords: ["publicbank", "pbebank", "mypb"],
    shortKeywords: [],
  },
  {
    id: "rhb",
    name: "RHB",
    officialDomains: ["rhbgroup.com", "rhb.com.my"],
    keywords: ["rhbgroup", "rhbnow"],
    shortKeywords: ["rhb"],
  },
  {
    id: "hongleong",
    name: "Hong Leong Bank",
    officialDomains: [
      "hongleongconnect.my",
      "hlb.com.my",
      "hlisb.com.my",
      "hlbepay.com.my",
      "hongleong.com.my",
    ],
    keywords: ["hongleongconnect", "hongleong", "hlbconnect"],
    shortKeywords: ["hlb"],
  },
  {
    id: "bankislam",
    name: "Bank Islam",
    officialDomains: ["bankislam.biz", "bankislam.com", "bimb.com"],
    keywords: ["bankislam", "bimbmobile"],
    shortKeywords: ["bimb"],
  },
  {
    id: "ambank",
    name: "AmBank",
    officialDomains: ["ambank.com.my", "ambankgroup.com", "amonline.com.my"],
    keywords: ["ambank", "amonline"],
    shortKeywords: [],
  },
  {
    id: "tng",
    name: "Touch 'n Go",
    officialDomains: ["touchngo.com.my", "tngdigital.com.my"],
    keywords: ["touchngo", "touchngoewallet", "tngdigital", "tngwallet"],
    shortKeywords: ["tng"],
  },
  {
    id: "duitnow",
    name: "DuitNow",
    officialDomains: ["duitnow.my", "paynet.my"],
    keywords: ["duitnow"],
    shortKeywords: [],
  },
  {
    id: "lhdn",
    name: "LHDN",
    officialDomains: ["hasil.gov.my"],
    keywords: ["lhdn", "mytax", "hasilgov"],
    shortKeywords: [],
  },
  {
    id: "pdrm",
    name: "PDRM",
    officialDomains: ["rmp.gov.my"],
    keywords: ["pdrm", "rmpgov", "semakmule"],
    shortKeywords: [],
  },
  {
    id: "jpj",
    name: "JPJ",
    officialDomains: ["jpj.gov.my"],
    keywords: ["jpjmy", "myjpj"],
    shortKeywords: ["jpj"],
  },
  {
    id: "kwsp",
    name: "KWSP / EPF",
    officialDomains: ["kwsp.gov.my"],
    keywords: ["kwsp", "epfmalaysia"],
    shortKeywords: ["epf"],
  },
  {
    id: "pos",
    name: "Pos Malaysia / PosLaju",
    officialDomains: ["pos.com.my", "poslaju.com.my"],
    keywords: ["poslaju", "posmalaysia"],
    shortKeywords: [],
  },
  {
    id: "shopee",
    name: "Shopee",
    officialDomains: ["shopee.com.my"],
    keywords: ["shopee"],
    shortKeywords: [],
  },
  {
    id: "lazada",
    name: "Lazada",
    officialDomains: ["lazada.com.my"],
    keywords: ["lazada"],
    shortKeywords: [],
  },
  {
    id: "grab",
    name: "Grab",
    officialDomains: ["grab.com", "grab.com.my"],
    keywords: ["grabpay", "grabfood"],
    shortKeywords: ["grab"],
  },
];

export const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "icu",
  "buzz",
  "vip",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "loan",
  "work",
]);

export const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "s.id",
  "tiny.cc",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "rebrand.ly",
]);

export const DANGEROUS_EXTENSIONS = [
  ".apk",
  ".exe",
  ".scr",
  ".msi",
  ".bat",
  ".cmd",
  ".dll",
  ".jar",
];
