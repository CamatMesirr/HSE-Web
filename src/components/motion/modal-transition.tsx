// ============================================================================
// ModalTransition — transisi modal HSE, mengikuti pola Motion Primitives
// Dialog (https://motion-primitives.com/docs/dialog):
//   backdrop fade + panel opacity/scale/y, masuk 250 ms, keluar 150 ms,
//   ease [0.16, 1, 0.3, 1] (keluar dari dialog Motion Primitives).
// Komponen Dialog Motion Primitives sendiri TIDAK dipakai: hook pendampingnya
// (usePreventScroll, Adobe react-spectrum) tidak pernah ter-fetch utuh, dan
// modal yang ada sudah menangani Escape/klik-backdrop sendiri. File ini hanya
// meminjam pola transisinya, di atas AnimatePresence + motion/react.
// Dipakai oleh ke-10 modal (ReportModal, AparFormModal, K3DocumentFormModal,
// EmployeeFormModal, ManHoursModal, HazardCategoryManager, CloudSettingsModal,
// PhotoLightboxModal, K3DocumentDetailModal, EmployeeDetailModal) dengan
// className overlay/panel dan handler klik yang sama persis seperti sebelumnya.
// ============================================================================

import { AnimatePresence, motion } from 'motion/react';
import type { Variants } from 'motion/react';
import type { ReactNode } from 'react';

const panelVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.15, ease: 'easeOut' },
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
  },
};

type ModalTransitionProps = {
  isOpen: boolean;
  overlayClassName: string;
  panelClassName: string;
  labelledBy?: string;
  onOverlayClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onPanelClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
};

export function ModalTransition({
  isOpen,
  overlayClassName,
  panelClassName,
  labelledBy,
  onOverlayClick,
  onPanelClick,
  children,
}: ModalTransitionProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={overlayClassName}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          onClick={onOverlayClick}
        >
          <motion.div
            className={panelClassName}
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            onClick={onPanelClick}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
