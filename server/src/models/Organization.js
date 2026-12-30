import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      default: 'HealthSphere Enterprise',
    },
    code: {
      type: String,
      default: 'HS-HQ',
    },
    logo: {
      type: String,
      default: '',
    },
    contactEmail: {
      type: String,
      default: 'admin@healthsphere.local',
    },
    contactPhone: {
      type: String,
      default: '+1 (555) 019-2834',
    },
    address: {
      street: { type: String, default: '100 Medical Plaza, Suite 400' },
      city: { type: String, default: 'Metropolis' },
      state: { type: String, default: 'NY' },
      postalCode: { type: String, default: '10001' },
      country: { type: String, default: 'USA' },
    },
    settings: {
      occupationalHealthCenters: {
        type: [String],
        default: ['OHC Main Campus', 'OHC Logistics Hub', 'OHC West Facility'],
      },
      workLocations: {
        type: [String],
        default: ['Headquarters', 'Manufacturing Unit 1', 'Warehouse A', 'Research Lab', 'Remote'],
      },
      medicineThresholds: {
        nearExpiryDays: { type: Number, default: 60 },
        lowStockDefault: { type: Number, default: 20 },
      },
      checkupFrequencies: {
        annual: { type: Number, default: 365 },
        periodic: { type: Number, default: 180 },
        preEmployment: { type: Number, default: 0 },
      },
      wasteCategories: {
        type: [String],
        default: [
          'yellow_infectious',
          'red_plastic',
          'white_sharps',
          'blue_glassware',
          'cytotoxic_hazardous',
        ],
      },
    },
  },
  { timestamps: true }
);

export const Organization = mongoose.model('Organization', organizationSchema);
