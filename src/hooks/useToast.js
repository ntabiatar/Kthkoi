// src/hooks/useToast.js
import { useContext, useCallback } from 'react';
import { AppContext } from '../context/AppContext';

export function useToast() {
 const { addToast, removeToast } = useContext(AppContext);

 const showSuccess = useCallback(
   (message) => {
     addToast(message, 'success');
   },
   [addToast]
 );

 const showError = useCallback(
   (message) => {
     addToast(message, 'error');
   },
   [addToast]
 );

 const showWarning = useCallback(
   (message) => {
     addToast(message, 'warning');
   },
   [addToast]
 );

 const showInfo = useCallback(
   (message) => {
     addToast(message, 'info');
   },
   [addToast]
 );

 return {
   showSuccess,
   showError,
   showWarning,
   showInfo,
   removeToast
 };
}
