/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TagConstant {
  id: string;
  name: string;
  color: string;
}

export const DEFAULT_TAGS: TagConstant[] = [
  { id: '1', name: 'Favorit', color: '#ef4444' },
  { id: '2', name: 'Membaca', color: '#3b82f6' },
  { id: '3', name: 'Selesai', color: '#10b981' },
  { id: '4', name: 'Rencana', color: '#f59e0b' }
];

export const DEFAULT_COLOR_PALETTE: string[] = [
  '#ef4444', 
  '#ea580c', 
  '#f59e0b', 
  '#10b981', 
  '#06b6d4', 
  '#3b82f6', 
  '#8b5cf6', 
  '#ec4899'
];
