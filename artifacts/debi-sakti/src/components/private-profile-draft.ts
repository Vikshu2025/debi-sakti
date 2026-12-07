export type SocialLinkDraft = {
  id: string;
  platform: string;
  url: string;
};

export type PrivateProfileDraft = {
  addressLine1: string;
  addressLine2: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  country: string;
  mobile: string;
  email: string;
  socialLinks: SocialLinkDraft[];
  otherCommunicationDetails: string;
  profession: string;
  designation: string;
  organisation: string;
  industry: string;
  professionalWebsite: string;
};

export function createEmptyPrivateProfileDraft(): PrivateProfileDraft {
  return {
    addressLine1: "",
    addressLine2: "",
    locality: "",
    city: "",
    district: "",
    state: "",
    postalCode: "",
    country: "",
    mobile: "",
    email: "",
    socialLinks: [],
    otherCommunicationDetails: "",
    profession: "",
    designation: "",
    organisation: "",
    industry: "",
    professionalWebsite: "",
  };
}

export function appendSocialLink(links: SocialLinkDraft[], id: string): SocialLinkDraft[] {
  return [...links, { id, platform: "", url: "" }];
}

export function removeSocialLink(links: SocialLinkDraft[], id: string): SocialLinkDraft[] {
  return links.filter(link => link.id !== id);
}

export function clearCommunicationDraft(current: PrivateProfileDraft): PrivateProfileDraft {
  return {
    ...current,
    addressLine1: "",
    addressLine2: "",
    locality: "",
    city: "",
    district: "",
    state: "",
    postalCode: "",
    country: "",
    mobile: "",
    email: "",
    socialLinks: [],
    otherCommunicationDetails: "",
  };
}

export function clearProfessionalDraft(current: PrivateProfileDraft): PrivateProfileDraft {
  return {
    ...current,
    profession: "",
    designation: "",
    organisation: "",
    industry: "",
    professionalWebsite: "",
  };
}
