import type { StaffAppearance } from './profile-appearance.ts'
import type { ProfileLink } from './profile-links.ts'
import { departments, type Department } from '../departments/departments.ts'

// Local sample records only. Business inquiries are sales leads, not membership grants.
export const views = [
  'overview',
  'staff',
  'appearance',
  'cards',
  'addons',
  'billing',
  'settings',
] as const
export type View = (typeof views)[number]
export const cardTypes = [
  {
    name: 'Apcard 6',
    material: 'Plastic',
    price: 25,
    finishes: ['Black', 'Navy', 'White'],
    description: 'A durable PVC card for everyday use, with NFC and a personalised staff profile.',
  },
  {
    name: 'Apcard 6+',
    material: 'Metal / Wood',
    price: 120,
    finishes: ['Gold', 'Silver', 'Walnut'],
    description: 'A premium NFC card with a metal or natural wood finish for your team.',
  },
] as const
export const addons = [
  {
    id: 'attendance',
    name: 'Attendance Tracking',
    short: 'Attendance',
    fee: 5000,
    detail: 'Track daily check-ins and staff hours.',
  },
  {
    id: 'access',
    name: 'Access Control',
    short: 'Access',
    fee: 8000,
    detail: 'Manage staff permissions for secure spaces.',
  },
  {
    id: 'birthday',
    name: 'Birthday Automation',
    short: 'Birthday',
    fee: 2000,
    detail: 'Send birthday greetings and perks to staff.',
  },
] as const
export type AddonId = (typeof addons)[number]['id']
export const methods = [
  { bank: 'GTBank', label: 'GTB', last: '2847', expires: '12/2026' },
  { bank: 'Access Bank', label: 'AB', last: '6018', expires: '09/2028' },
]
export const invoices = ['Jun 15, 2026', 'May 15, 2026'].map((date) => ({
  date,
  description: 'Monthly billing (50 staff + add-ons)',
  amount: 57000,
  status: 'Paid',
}))

export interface Member {
  name: string
  email: string
  department: Department
  handle: string
  card: 'Delivered' | 'Pending' | 'N/A'
  status: 'Active' | 'Inactive' | 'Invited'
}
export interface Order {
  id: string
  type: 0 | 1
  finish: string
  quantity: number
  status: 'Delivered' | 'In Transit' | 'Pending'
  date: string
}
export interface Activity {
  name: string
  action: string
  date: string
  status: 'Active' | 'Inactive' | 'Pending'
  avatar?: string
}
export interface Workspace {
  company: string
  industry: string
  subdomain: string
  seats: number
  annual: number
  payment: number
  enabled: AddonId[]
  appearance?: StaffAppearance
  profileLinks: ProfileLink[]
  staff: Member[]
  orders: Order[]
  activity: Activity[]
}
const people = [
  'Sarah Chen',
  'James Okafor',
  'Maria Garcia',
  'David Kipchoge',
  'Ada Okafor',
  'Tunde Bello',
  'Zara Musa',
  'Daniel Cole',
  'Jade Peters',
  'Ife Adebayo',
  'Zainab Lawal',
  'Yusuf Talabi',
  'Ryan Wright',
  'Ama Boateng',
  'Paul Eze',
  'Janet Nwosu',
  'Tobi Adeyemi',
  'Mary Davies',
  'Nancy Liu',
  'Ayo Benson',
  'David Cole',
  'Ella Obi',
  'Dayo Jimoh',
  'Sofia Jones',
  'Sade Adeola',
  'Nick Stone',
  'Hassan Umar',
  'Chika Udo',
  'Tara Smith',
]
export const sample: Workspace = {
  company: 'ACME',
  industry: 'Agency',
  subdomain: 'acme',
  seats: 50,
  annual: 600000,
  payment: 0,
  enabled: ['attendance', 'birthday'],
  profileLinks: [],
  staff: people.map((name, i) => {
    const handle = i === 20 ? 'david-cole' : name.split(' ')[0].toLowerCase()
    return {
      name,
      handle,
      email: handle + '@acme.example',
      department: departments[i % 4],
      card: i === 3 || i > 24 ? 'N/A' : [2, 8, 14, 22].includes(i) ? 'Pending' : 'Delivered',
      status: i === 3 ? 'Inactive' : 'Active',
    }
  }),
  orders: [
    {
      id: 'ORD-2026-0024',
      type: 0,
      finish: 'Black',
      quantity: 15,
      status: 'Delivered',
      date: 'Oct 12, 2026',
    },
    {
      id: 'ORD-2026-0018',
      type: 0,
      finish: 'Navy',
      quantity: 5,
      status: 'Delivered',
      date: 'Oct 05, 2026',
    },
    {
      id: 'ORD-2026-0003',
      type: 1,
      finish: 'Gold',
      quantity: 4,
      status: 'In Transit',
      date: 'Oct 18, 2026',
    },
  ],
  activity: [
    {
      name: people[0],
      action: 'Card delivered',
      date: 'Today',
      status: 'Active',
      avatar: '/icons/avatar-1.svg',
    },
    {
      name: people[1],
      action: 'Profile activated',
      date: 'Yesterday',
      status: 'Active',
      avatar: '/icons/avatar-2.svg',
    },
    {
      name: people[2],
      action: 'Card ordered',
      date: '2 days ago',
      status: 'Pending',
      avatar: '/icons/avatar-3.svg',
    },
    {
      name: people[3],
      action: 'Profile deactivated',
      date: '5 days ago',
      status: 'Inactive',
      avatar: '/icons/avatar-4.svg',
    },
    { name: people[4], action: 'Card delivered', date: '6 days ago', status: 'Active' },
    { name: people[5], action: 'Profile activated', date: 'Last week', status: 'Active' },
  ],
}
export function summarize(data: Workspace) {
  const active = data.staff.filter((m) => m.status === 'Active').length
  const invited = data.staff.filter((m) => m.status === 'Invited').length
  const ordered = data.orders.reduce((n, o) => n + o.quantity, 0)
  const pending = data.orders.reduce((n, o) => (o.status === 'Delivered' ? n : n + o.quantity), 0)
  const features = addons.filter((a) => data.enabled.includes(a.id))
  return { active, invited, ordered, pending, features }
}

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG')
export const price = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2 })