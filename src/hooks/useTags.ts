/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { isValidCSSColor } from '../utils/colorUtils';
import { TagConstant, DEFAULT_TAGS, DEFAULT_COLOR_PALETTE } from '../constants/tagConstants';
import { safeLocalStorage, safeJsonParse } from '../utils/storage';

export interface Tag extends TagConstant {}

export function useTags(currentLang: 'id' | 'en' = 'id') {
  // Tags State
  const [tags, setTags] = useState<Tag[]>(() => {
    const saved = safeLocalStorage.getItem('ManhwaReader_Tags');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    // Default tags
    safeLocalStorage.setItem('ManhwaReader_Tags', JSON.stringify(DEFAULT_TAGS));
    return DEFAULT_TAGS;
  });

  const [manhwaTags, setManhwaTags] = useState<Record<string, string[]>>(() => {
    const saved = safeLocalStorage.getItem('ManhwaReader_ManhwaTags');
    return safeJsonParse<Record<string, string[]>>(saved, {});
  });

  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  
  // Legacy compatibility helpers
  const selectedTagId = selectedTagIds[0] || null;
  const setSelectedTagId = (val: string | null | ((prev: string | null) => string | null)) => {
    if (typeof val === 'function') {
      const prevVal = selectedTagIds[0] || null;
      const newVal = val(prevVal);
      setSelectedTagIds(newVal ? [newVal] : []);
    } else {
      setSelectedTagIds(val ? [val] : []);
    }
  };

  const toggleTagFilter = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };
  const [isCreateTagPopupOpen, setIsCreateTagPopupOpen] = useState(false);
  const [showColorNamesHelp, setShowColorNamesHelp] = useState(false);
  const [colorSearchQuery, setColorSearchQuery] = useState('');
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#ea580c'); // Default orange accent
  const [recentCustomColors, setRecentCustomColors] = useState<string[]>(() => {
    const saved = safeLocalStorage.getItem('ManhwaReader_RecentCustomColors');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(color => color && color.trim() !== '' && isValidCSSColor(color));
        }
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const handleCreateTag = () => {
    if (!newTagName.trim()) return;
    const trimmedName = newTagName.trim();
    
    // Check for case-insensitive duplicate tag name
    if (tags.some(t => t.name.toLowerCase() === trimmedName.toLowerCase())) {
      const msg = currentLang === 'id'
        ? `Tag dengan nama "${trimmedName}" sudah ada!`
        : `A tag named "${trimmedName}" already exists!`;
      alert(msg);
      return;
    }

    const newTag = {
      id: Date.now().toString(),
      name: trimmedName,
      color: newTagColor
    };
    const updatedTags = [...tags, newTag];
    setTags(updatedTags);
    safeLocalStorage.setItem('ManhwaReader_Tags', JSON.stringify(updatedTags));

    if (newTagColor && !DEFAULT_COLOR_PALETTE.includes(newTagColor) && isValidCSSColor(newTagColor)) {
      const updatedRecent = [newTagColor, ...recentCustomColors.filter(c => c !== newTagColor)].slice(0, 16);
      setRecentCustomColors(updatedRecent);
      safeLocalStorage.setItem('ManhwaReader_RecentCustomColors', JSON.stringify(updatedRecent));
    }

    setNewTagName('');
    setIsCreateTagPopupOpen(false);
  };

  const handleDeleteTag = (tagId: string) => {
    const updatedTags = tags.filter(t => t.id !== tagId);
    setTags(updatedTags);
    safeLocalStorage.setItem('ManhwaReader_Tags', JSON.stringify(updatedTags));
    
    // Also remove tag from all manhwas
    const updatedManhwaTags = { ...manhwaTags };
    Object.keys(updatedManhwaTags).forEach((mId) => {
      updatedManhwaTags[mId] = updatedManhwaTags[mId].filter(id => id !== tagId);
    });
    setManhwaTags(updatedManhwaTags);
    safeLocalStorage.setItem('ManhwaReader_ManhwaTags', JSON.stringify(updatedManhwaTags));

    setSelectedTagIds((prev) => prev.filter((id) => id !== tagId));
  };

  const handleToggleTagOnManhwa = (manhwaId: string, tagId: string) => {
    const updatedManhwaTags = { ...manhwaTags };
    const currentList = updatedManhwaTags[manhwaId] || [];
    if (currentList.includes(tagId)) {
      updatedManhwaTags[manhwaId] = currentList.filter(id => id !== tagId);
    } else {
      updatedManhwaTags[manhwaId] = [...currentList, tagId];
    }
    setManhwaTags(updatedManhwaTags);
    safeLocalStorage.setItem('ManhwaReader_ManhwaTags', JSON.stringify(updatedManhwaTags));
  };

  const handleUpdateTag = (tagId: string, updatedName: string, updatedColor?: string) => {
    if (!updatedName.trim()) return;
    const trimmedName = updatedName.trim();
    
    // Check for case-insensitive duplicate tag name (excluding the tag being updated itself)
    if (tags.some(t => t.id !== tagId && t.name.toLowerCase() === trimmedName.toLowerCase())) {
      const msg = currentLang === 'id'
        ? `Tag dengan nama "${trimmedName}" sudah ada!`
        : `A tag named "${trimmedName}" already exists!`;
      alert(msg);
      return;
    }

    const updatedTags = tags.map(t => {
      if (t.id === tagId) {
        return {
          ...t,
          name: trimmedName,
          color: updatedColor || t.color
        };
      }
      return t;
    });

    setTags(updatedTags);
    safeLocalStorage.setItem('ManhwaReader_Tags', JSON.stringify(updatedTags));
  };

  return {
    tags,
    setTags,
    manhwaTags,
    setManhwaTags,
    selectedTagId,
    setSelectedTagId,
    selectedTagIds,
    setSelectedTagIds,
    toggleTagFilter,
    isCreateTagPopupOpen,
    setIsCreateTagPopupOpen,
    showColorNamesHelp,
    setShowColorNamesHelp,
    colorSearchQuery,
    setColorSearchQuery,
    isTagPickerOpen,
    setIsTagPickerOpen,
    newTagName,
    setNewTagName,
    newTagColor,
    setNewTagColor,
    recentCustomColors,
    setRecentCustomColors,
    handleCreateTag,
    handleDeleteTag,
    handleToggleTagOnManhwa,
    handleUpdateTag
  };
}
