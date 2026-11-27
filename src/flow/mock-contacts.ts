import type { ContactField } from './types';

export type MockContact = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  status: string;
  createdAt: string;
};

export const mockContacts: MockContact[] = [
  {
    id: 'contact-ada-lovelace',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.test',
    company: 'Analytical Engines',
    status: 'Trial',
    createdAt: '2026-01-03',
  },
  {
    id: 'contact-grace-hopper',
    firstName: 'Grace',
    lastName: 'Hopper',
    email: 'grace@example.test',
    company: 'Compilers Inc.',
    status: 'Customer',
    createdAt: '2025-11-18',
  },
  {
    id: 'contact-katherine-johnson',
    firstName: 'Katherine',
    lastName: 'Johnson',
    email: 'katherine@example.test',
    company: 'Orbital Systems',
    status: 'Trial',
    createdAt: '2026-03-22',
  },
  {
    id: 'contact-dorothy-vaughan',
    firstName: 'Dorothy',
    lastName: 'Vaughan',
    email: 'dorothy@example.test',
    company: 'Northstar Labs',
    status: 'Lead',
    createdAt: '2026-05-09',
  },
  {
    id: 'contact-katherine-bouman',
    firstName: 'Katie',
    lastName: 'Bouman',
    email: 'katie@example.test',
    company: 'Black Hole Imaging',
    status: 'Trial',
    createdAt: '2026-02-14',
  },
  {
    id: 'contact-margaret-hamilton',
    firstName: 'Margaret',
    lastName: 'Hamilton',
    email: 'margaret@example.test',
    company: 'Apollo Software',
    status: 'Customer',
    createdAt: '2025-12-01',
  },
  {
    id: 'contact-mary-jackson',
    firstName: 'Mary',
    lastName: 'Jackson',
    email: 'mary@example.test',
    company: 'Aerospace Group',
    status: 'Lead',
    createdAt: '2026-04-17',
  },
  {
    id: 'contact-sewanu-adebayo',
    firstName: 'Sewanu',
    lastName: 'Adebayo',
    email: 'sewanu@example.test',
    company: 'Sequence Studio',
    status: 'Trial',
    createdAt: '2026-06-02',
  },
];

export const mockContactSchema: ContactField[] = [
  { id: 'firstName', label: 'First name', type: 'text', required: true },
  { id: 'lastName', label: 'Last name', type: 'text', required: true },
  { id: 'email', label: 'Email', type: 'email', required: true },
  { id: 'company', label: 'Company', type: 'text' },
  { id: 'status', label: 'Status', type: 'text' },
  { id: 'createdAt', label: 'Created at', type: 'date' },
];
