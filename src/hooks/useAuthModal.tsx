'use client';

import { useState } from 'react';

export const useAuthModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [initialMode, setInitialMode] = useState<'login' | 'signup'>('login');

  const openLogin = () => {
    setInitialMode('login');
    setIsOpen(true);
  };

  const openSignup = () => {
    setInitialMode('signup');
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
  };

  return {
    isOpen,
    initialMode,
    openLogin,
    openSignup,
    close,
  };
};
