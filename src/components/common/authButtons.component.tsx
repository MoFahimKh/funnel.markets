// 'use client';

// import React, { useEffect, useState } from 'react';
// import { motion } from 'framer-motion';
// import { useAuthModal } from '@/hooks/useAuthModal';
// import AuthModal from './authModal.component';
// import { useLogin } from '@privy-io/react-auth';
// import { toast } from 'sonner';
// import { LOGIN_INTENT_KEY } from '@/constants/constants';
// import { twMerge } from 'tailwind-merge';
// import { Tooltip } from './tooltip';

// export const AuthButtons: React.FC = () => {
//   const { isOpen, initialMode, close } = useAuthModal();
//   const { login } = useLogin();

//   const [hasRefCode, setHasRefCode] = useState(false);

//   useEffect(() => {
//     if (typeof window === 'undefined') return;
//     const ref = new URLSearchParams(window.location.search).get(
//       'referral_code',
//     );
//     setHasRefCode(Boolean(ref));
//   }, []);

//   const handleLogin = async () => {
//     if (!hasRefCode) return;
//     sessionStorage.setItem(LOGIN_INTENT_KEY, 'true');
//     try {
//       await login();
//     } catch (error) {
//       toast.error('Login failed!');
//       sessionStorage.removeItem(LOGIN_INTENT_KEY);
//       console.error('Login attempt failed:', error);
//     }
//   };

//   return (
//     <div className="relative">
//       <div className="flex gap-4">
//         {!hasRefCode ? (
//           <Tooltip
//             text={
//               <>
//                 Need referral
//                 <br />
//                 to login
//               </>
//             }
//             placement="bottom"
//           >
//             <motion.button
//               onClick={handleLogin}
//               disabled={!hasRefCode}
//               className={twMerge(
//                 'flex items-center space-x-2 px-4 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs transition-all duration-200 transform',
//                 'hover:shadow-lg hover:bg-gray-100 hover:scale-[1.01] active:scale-95',
//                 !hasRefCode &&
//                   'opacity-50 cursor-not-allowed hover:shadow-none hover:bg-offwhite hover:scale-100',
//               )}
//               whileHover={hasRefCode ? { scale: 1.05 } : undefined}
//               whileTap={hasRefCode ? { scale: 0.95 } : undefined}
//             >
//               Login
//             </motion.button>
//           </Tooltip>
//         ) : (
//           <motion.button
//             onClick={handleLogin}
//             disabled={!hasRefCode}
//             className={twMerge(
//               'flex items-center space-x-2 px-4 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs transition-all duration-200 transform',
//               'hover:shadow-lg hover:bg-gray-100 hover:scale-[1.01] active:scale-95',
//               !hasRefCode &&
//                 'opacity-50 cursor-not-allowed hover:shadow-none hover:bg-offwhite hover:scale-100',
//             )}
//             whileHover={hasRefCode ? { scale: 1.05 } : undefined}
//             whileTap={hasRefCode ? { scale: 0.95 } : undefined}
//           >
//             Login
//           </motion.button>
//         )}
//       </div>

//       <AuthModal isOpen={isOpen} onClose={close} initialMode={initialMode} />
//     </div>
//   );
// };

import { LOGIN_INTENT_KEY } from '@/constants/constants';
import { useAuthModal } from '@/hooks/useAuthModal';
import { useLogin } from '@privy-io/react-auth';
import { motion } from 'framer-motion';
import React from 'react';
import { toast } from 'sonner';
import AuthModal from './authModal.component';

export const AuthButtons: React.FC = () => {
  const { isOpen, initialMode, openLogin, openSignup, close } = useAuthModal();
  const { login } = useLogin();

  const handleLogin = async () => {
    sessionStorage.setItem(LOGIN_INTENT_KEY, 'true');
    try {
      await login();
    } catch (error) {
      toast.error('Login failed!');
      sessionStorage.removeItem(LOGIN_INTENT_KEY);
      console.error('Login attempt failed:', error);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-4">
        <motion.button
          onClick={handleLogin}
          className="bg-offwhite rounded-default flex transform cursor-pointer items-center space-x-2 px-4 py-1.5 text-sm font-semibold text-gray-900 transition-all duration-200 hover:scale-[1.01] hover:bg-gray-100 hover:shadow-lg active:scale-95 md:py-1.5"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}>
          Login
        </motion.button>

        {/* <motion.button
          onClick={openSignup}
          className="flex items-center space-x-2 px-4 py-2 bg-offwhite text-gray-900 rounded-default font-medium text-xs hover:bg-gray-100 transition-all duration-200 hover:shadow-lg transform hover:scale-[1.01] active:scale-95 cursor-pointer"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Sign Up
        </motion.button> */}
      </div>

      <AuthModal
        isOpen={isOpen}
        onClose={close}
        initialMode={initialMode}
      />
    </div>
  );
};
