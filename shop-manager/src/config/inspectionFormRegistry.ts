export type InspectionFormStatus = 'prototype' | 'production';

export interface InspectionFormDefinition {
  slug: string;
  name: string;
  description: string;
  category: string;
  audience: string;
  previewUrl: string;
  status: InspectionFormStatus;
  capabilities: string[];
}

/**
 * Central catalog for inspection forms. Future forms should be registered
 * here instead of adding one-off routes to App.tsx.
 */
export const INSPECTION_FORMS: InspectionFormDefinition[] = [
  {
    slug: 'vehicle',
    name: 'Vehicle Digital Inspection',
    description: 'VIN-linked automotive condition, safety, damage, evidence, authorization, and final report workflow.',
    category: 'Universal Automotive',
    audience: 'Automotive repair shops and vehicle inspectors',
    previewUrl: '/inspection-forms/vehicle/index.html',
    status: 'prototype',
    capabilities: ['Vehicle identity', 'Condition checklist', 'Damage map', 'Photos', 'Signatures', 'JSON export'],
  },
  {
    slug: 'detailing',
    name: 'Pre-Detail / Car Wash Check-In',
    description: 'Pre-existing condition, service limitations, finish risk, quote, evidence, and customer authorization.',
    category: 'Body, Paint, Glass and Appearance',
    audience: 'Detailing and car-wash businesses',
    previewUrl: '/inspection-forms/detailing/index.html',
    status: 'prototype',
    capabilities: ['Dynamic services', 'Finish risk', 'Damage map', 'Photo evidence', 'Quote', 'Authorization'],
  },
  {
    slug: 'motorcycle',
    name: 'Motorcycle Digital Inspection',
    description: 'Inspection workflows for motorcycles, scooters, underbones, trikes, and electric two/three-wheel vehicles.',
    category: 'Motorcycle and Tricycle',
    audience: 'Motorcycle repair, sales, and detailing businesses',
    previewUrl: '/inspection-forms/motorcycle/index.html',
    status: 'prototype',
    capabilities: ['Pre-service', 'Pre-listing', 'Damage map', 'Safety score', 'Photos', 'Signatures'],
  },
];

export const getInspectionForm = (slug: string | undefined) =>
  INSPECTION_FORMS.find((form) => form.slug === slug);

