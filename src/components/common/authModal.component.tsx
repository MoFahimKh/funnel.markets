'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useLogin, usePrivy } from '@privy-io/react-auth';
import { useLoginWithOAuth } from '@privy-io/react-auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
}
const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
}) => {
  const { login } = useLogin();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { state, loading, initOAuth } = useLoginWithOAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'signup' && password !== confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    setEmail('');
    setPassword('');
    setConfirmPassword('');
    onClose();
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  const modalVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
      y: 50,
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        type: 'spring',
        damping: 25,
        stiffness: 300,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.8,
      y: 50,
      transition: {
        duration: 0.2,
      },
    },
  };

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 },
  };

  useEffect(() => {
    setMode(initialMode);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  }, [initialMode]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 border"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            className="rounded-default px-6 py-4 w-full max-w-md relative border border-default bg-[#1D1D1D]"
            //@ts-expect-error : ignore this
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-6 text-gray-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            <div className="mb-7">
              <h2 className="text-white text-base font-bold tracking-wider mb-2">
                {mode === 'login' ? 'LOG IN' : 'SIGN UP'}
              </h2>
              <p className="text-gray-400 text-xxs">
                {mode === 'login' ? (
                  <>
                    DON'T HAVE AN ACCOUNT YET?{' '}
                    <button
                      onClick={toggleMode}
                      className="text-green-400 hover:text-green-300 font-medium transition-colors"
                    >
                      SIGN UP
                    </button>
                  </>
                ) : (
                  <>
                    ALREADY HAVE AN ACCOUNT?{' '}
                    <button
                      onClick={toggleMode}
                      className="text-green-400 hover:text-green-300 font-medium transition-colors"
                    >
                      LOG IN
                    </button>
                  </>
                )}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="my-3">
              <div className="mb-6">
                <label className="block text-white font-medium mb-3 tracking-wide text-sm">
                  EMAIL
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ENTER EMAIL"
                  className="text-sm w-full bg-[#2B2B2B] border border-default rounded-default px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:border-green-400 focus:ring-1 focus:ring-green-400 transition-colors"
                  required
                />
              </div>

              <div className={twMerge(mode === 'signup' ? 'mb-6' : 'mb-2')}>
                <label className="block text-white font-medium mb-3 tracking-wide text-sm">
                  PASSWORD
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ENTER PASSWORD"
                  className="text-sm w-full bg-[#2B2B2B] border border-default rounded-default px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:border-green-400 focus:ring-1 focus:ring-green-400 transition-colors"
                  required
                />
              </div>

              {mode === 'signup' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mb-6 overflow-hidden"
                >
                  <label className="block text-white font-medium mb-3 tracking-wide text-sm">
                    CONFIRM PASSWORD
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="CONFIRM PASSWORD"
                    className="text-sm w-full bg-[#2B2B2B] border border-default rounded-default px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:border-green-400 focus:ring-1 focus:ring-green-400 transition-colors"
                    required
                  />
                </motion.div>
              )}

              {mode === 'login' && (
                <div className="text-right mb-6">
                  <button
                    type="button"
                    className="text-gray-400 hover:text-white text-xs font-medium transition-colors"
                  >
                    FORGOT PASSWORD?
                  </button>
                </div>
              )}

              <motion.button
                type="submit"
                className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-sm hover:bg-gray-100 transition-all duration-200 hover:shadow-lg transform hover:scale-[1.01] active:scale-95 cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {mode === 'login' ? 'LOGIN' : 'SIGN UP'}
              </motion.button>

              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/20"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-2 text-white/50 bg-[#1d1d1d]">OR</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-6">
                <a
                  href="https://t.me/acc8uiBot?start=login"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <motion.button
                    type="button"
                    className="w-full flex items-center justify-center space-x-2 px-6 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs hover:bg-gray-100 transition-all duration-200 hover:shadow-lg transform hover:scale-[1.01] active:scale-95 cursor-pointer uppercase"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    TELEGRAM
                  </motion.button>
                </a>

                <motion.button
                  type="button"
                  className="w-full flex items-center justify-center space-x-2 px-6 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs hover:bg-gray-100 transition-all duration-200 hover:shadow-lg transform hover:scale-[1.01] active:scale-95 cursor-pointer uppercase"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Metamask
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
