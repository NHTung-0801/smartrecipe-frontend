import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, PackageOpen, ChevronLeft, ChevronRight, Soup, Play, Pause, RotateCcw, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import s from '../../styles/components/CookingMode.module.css';

import { toast } from 'react-toastify';
import api from '../../services/api';
import CookSuccessToast from './CookSuccessToast';

const TIMER_PRESETS_MIN = [1, 3, 5, 10, 15];

function formatCountdown(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const CookingMode = ({ recipe, onClose, onSuccess, isPractice = false, selectedServings }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Lock body scroll when active
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Countdown timer effect
  useEffect(() => {
    if (!isTimerRunning || remainingSeconds <= 0) return undefined;
    const intervalId = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          toast.info('⏰ Hết giờ hẹn nấu ăn rồi!', { autoClose: 6000 });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, [isTimerRunning, remainingSeconds]);

  const startPresetTimer = (minutes) => {
    setRemainingSeconds(minutes * 60);
    setIsTimerRunning(true);
  };

  if (!recipe || !recipe.steps || recipe.steps.length === 0) {
    return createPortal(
      <div className={s.overlay}>
        <div className={s.header}>
          <button onClick={onClose} className={s.backButton}>
            <ArrowLeft size={20} /> Thoát Chế Độ Nấu
          </button>
        </div>
        <div className={s.body}>
          <div className="bg-white text-gray-800 p-8 rounded-2xl text-center">
            <h3 className="text-xl font-bold mb-2">Công thức này chưa có hướng dẫn</h3>
            <p className="text-gray-500 mb-6">Vui lòng quay lại và thêm các bước thực hiện.</p>
            <button onClick={onClose} className="px-6 py-2 bg-[#a13923] text-white rounded-full font-semibold">
              Quay lại
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const steps = recipe.steps;
  const currentStep = steps[currentStepIndex];
  const progressPercentage = ((currentStepIndex + 1) / steps.length) * 100;

  const handleNext = async () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      // Nếu là chế độ Nấu thử (Practice Mode) -> không gọi API trừ kho
      if (isPractice) {
        toast.success(
          '🎉 Bạn đã hoàn thành xem trước các bước nấu! Hãy chuẩn bị nguyên liệu và bắt đầu nấu thật bất cứ lúc nào.',
          { autoClose: 5000 }
        );
        onClose();
        return;
      }

      // Bước cuối cùng chế độ Nấu thật — ghi nhận nấu ăn và tự động trừ kho
      setCompleting(true);
      try {
        const servings = selectedServings || recipe.baseServings || 2;
        const res = await api.post(`/recipes/${recipe.id}/cook?servings=${servings}`);
        const journal = res.data?.data;
        const deductions = journal?.deductionSummary || [];

        queryClient.invalidateQueries({ queryKey: ['pantry'] });
        queryClient.invalidateQueries({ queryKey: ['pantry-summary'] });

        toast.success(
          <CookSuccessToast
            recipeTitle={recipe.title}
            deductions={deductions}
            onNavigatePantry={() => navigate('/pantry')}
            onNavigateJournal={() => navigate('/journal')}
          />,
          {
            icon: false,
            autoClose: 8000,
          }
        );

        onSuccess?.(journal);
      } catch (error) {
        console.error('Failed to log cook session', error);
        toast.error('Có lỗi khi ghi nhận buổi nấu, nhưng bạn đã hoàn thành rất tốt!');
      } finally {
        setCompleting(false);
        onClose();
      }
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };


  return createPortal(
    <div className={s.overlay}>
      {/* Header */}
      <div className={s.header}>
        <button onClick={onClose} className={s.backButton}>
          <ArrowLeft size={20} /> Thoát Chế Độ Nấu
        </button>
        
        <div className={s.headerTitle}>
          <div className="flex items-center justify-center gap-2">
            <h2>{recipe.title}</h2>
            {isPractice && (
              <span className="bg-amber-100 text-amber-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border border-amber-300">
                Nấu thử
              </span>
            )}
          </div>
          <p>
            {steps.length} Bước {recipe.cookTime ? `• ${recipe.cookTime} phút` : ''} 
            {isPractice ? ' • Chế độ trải nghiệm (không trừ kho)' : ''}
          </p>
        </div>
        
        <div className="relative">
          <button
            type="button"
            className={`${s.timerButton} ${remainingSeconds > 0 ? 'w-auto px-3.5 gap-1.5 bg-[#a13923] text-white border-[#a13923]' : ''}`}
            onClick={() => setShowTimer((prev) => !prev)}
            aria-label="Hẹn giờ nấu ăn"
            title="Hẹn giờ nấu ăn"
          >
            <Clock size={18} />
            {remainingSeconds > 0 && (
              <span className="text-xs font-bold tabular-nums">{formatCountdown(remainingSeconds)}</span>
            )}
          </button>

          {showTimer && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white text-[#3d271d] shadow-2xl border border-[#f0e3d9] p-4 z-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold flex items-center gap-1.5">
                  <Clock size={15} className="text-[#a13923]" /> Hẹn giờ nấu ăn
                </span>
                <button
                  type="button"
                  onClick={() => setShowTimer(false)}
                  className="text-gray-400 hover:text-gray-700 p-0.5 rounded-full"
                  aria-label="Đóng hẹn giờ"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="text-center font-heading text-3xl font-extrabold text-[#a13923] tabular-nums py-2 bg-[#fff8f4] rounded-xl border border-[#f0e3d9] mb-3">
                {formatCountdown(remainingSeconds)}
              </div>

              <div className="flex flex-wrap gap-1.5 justify-center mb-3">
                {TIMER_PRESETS_MIN.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => startPresetTimer(min)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-full bg-[#fdf3ee] text-[#a13923] hover:bg-[#a13923] hover:text-white transition-colors"
                  >
                    {min} phút
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (remainingSeconds === 0) {
                      startPresetTimer(5);
                    } else {
                      setIsTimerRunning((prev) => !prev);
                    }
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#a13923] hover:bg-[#8b311e] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  {isTimerRunning ? <><Pause size={13} /> Tạm dừng</> : <><Play size={13} /> Bắt đầu</>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsTimerRunning(false);
                    setRemainingSeconds(0);
                  }}
                  className="p-2 rounded-xl border border-[#e4d5cc] text-[#796255] hover:bg-[#f7ede7] transition-colors"
                  title="Đặt lại"
                  aria-label="Đặt lại hẹn giờ"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className={s.progressBarContainer}>
          <div className={s.progressBar} style={{ width: `${progressPercentage}%` }} />
        </div>
      </div>

      {/* Main Body */}
      <div className={s.body}>
        <div className={s.stepCard} key={currentStepIndex}> {/* key ensures re-animation on step change */}
          <div className={s.imageSection}>
            <div className={s.stepBadge}>{currentStep.stepNumber || currentStepIndex + 1}</div>
            {currentStep.imageUrl ? (
              <img 
                src={currentStep.imageUrl} 
                alt={`Bước ${currentStepIndex + 1}`} 
                className={s.stepImage} 
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#a13923] opacity-40 bg-[#fceceb]">
                <Soup size={120} strokeWidth={1} />
                <span className="mt-4 font-heading font-semibold text-xl tracking-wider">CHƯA CÓ HÌNH ẢNH</span>
              </div>
            )}
          </div>
          
          <div className={s.contentSection}>
            <h4 className={s.stepTitle}>
              {currentStep.title || (currentStepIndex === 0 ? 'CHUẨN BỊ' : 'THỰC HIỆN')}
            </h4>
            
            <div className={s.stepDescription}>
              {currentStep.instruction}
            </div>
            
            {/* Optional: Show ingredient hint on first step or similar */}
            {currentStepIndex === 0 && recipe.ingredients && recipe.ingredients.length > 0 && (
              <div className={s.ingredientsList}>
                <PackageOpen size={20} className="text-[#a13923] shrink-0" />
                <p>{recipe.ingredients.slice(0, 4).map(i => i.ingredientName).join(', ')}{recipe.ingredients.length > 4 ? '...' : ''}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={s.footer}>
        <button 
          className={`${s.navButton} ${s.prevButton}`} 
          onClick={handlePrev}
          disabled={currentStepIndex === 0}
        >
          <ChevronLeft size={20} /> Bước Trước
        </button>
        
        <div className={s.dots}>
          {steps.map((_, idx) => (
            <div 
              key={idx} 
              className={`${s.dot} ${idx === currentStepIndex ? s.dotActive : ''}`} 
            />
          ))}
        </div>
        
        <button 
          className={`${s.navButton} ${s.nextButton}`} 
          onClick={handleNext}
          disabled={completing}
        >
          {completing
            ? 'Đang lưu...'
            : currentStepIndex === steps.length - 1
              ? 'Hoàn thành'
              : 'Bước Tiếp Theo'
          }
          {currentStepIndex !== steps.length - 1 && !completing && <ChevronRight size={20} />}
        </button>
      </div>
    </div>,
    document.body
  );
};

export default CookingMode;
