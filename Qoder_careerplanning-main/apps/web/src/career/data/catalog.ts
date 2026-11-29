import { careerCategories as computerCategories, careerProfiles as computerProfiles, CATALOG_VERSION as COMPUTER_CATALOG_VERSION, industries as computerIndustries } from './computerCareers';
import { mediaCareers, mediaCategories, mediaIndustries, MEDIA_CATALOG_VERSION } from './mediaCareers';
import { validateCatalog } from '../services/validation';

export const CATALOG_VERSION = 'pathmap-careers-2026.11-v2';
export const careerCategories = [...computerCategories, ...mediaCategories];
export const careerProfiles = [...computerProfiles, ...mediaCareers];
export const industries = [...computerIndustries, ...mediaIndustries];

validateCatalog(careerProfiles);
export { COMPUTER_CATALOG_VERSION, MEDIA_CATALOG_VERSION };
