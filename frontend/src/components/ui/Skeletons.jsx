import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export const ShimmerStyle = "relative overflow-hidden bg-zinc-200 dark:bg-zinc-800 before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/20 dark:before:via-white/5 before:to-transparent";

export function QuestionCardSkeleton() {
  return (
    <div className="p-5 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex gap-4">
      <div className="hidden sm:flex flex-col items-center gap-4 min-w-[60px]">
        <div className={`w-12 h-12 rounded-full ${ShimmerStyle}`}></div>
        <div className={`w-8 h-4 rounded ${ShimmerStyle}`}></div>
      </div>
      <div className="flex-1 space-y-4">
        <div className={`h-6 w-3/4 rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-full rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-5/6 rounded ${ShimmerStyle}`}></div>
        <div className="flex gap-2 pt-2">
          <div className={`h-6 w-16 rounded-full ${ShimmerStyle}`}></div>
          <div className={`h-6 w-20 rounded-full ${ShimmerStyle}`}></div>
          <div className={`h-6 w-14 rounded-full ${ShimmerStyle}`}></div>
        </div>
      </div>
    </div>
  );
}

export function QuestionDetailSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <div className={`h-10 w-3/4 rounded-lg ${ShimmerStyle}`}></div>
        <div className="flex gap-4 items-center">
          <div className={`h-4 w-32 rounded ${ShimmerStyle}`}></div>
          <div className={`h-4 w-24 rounded ${ShimmerStyle}`}></div>
        </div>
      </div>
      <hr className="border-zinc-200 dark:border-zinc-800" />
      {/* Body */}
      <div className="flex gap-6">
        {/* Vote Sidebar */}
        <div className="hidden sm:flex flex-col items-center gap-4 w-12">
          <div className={`w-10 h-10 rounded-full ${ShimmerStyle}`}></div>
          <div className={`w-8 h-6 rounded ${ShimmerStyle}`}></div>
          <div className={`w-10 h-10 rounded-full ${ShimmerStyle}`}></div>
        </div>
        {/* Content */}
        <div className="flex-1 space-y-4">
          <div className={`h-4 w-full rounded ${ShimmerStyle}`}></div>
          <div className={`h-4 w-11/12 rounded ${ShimmerStyle}`}></div>
          <div className={`h-4 w-full rounded ${ShimmerStyle}`}></div>
          <div className={`h-4 w-5/6 rounded ${ShimmerStyle}`}></div>
          <div className={`h-32 w-full rounded-xl mt-6 ${ShimmerStyle}`}></div>
        </div>
      </div>
    </div>
  );
}

export function UserCardSkeleton() {
  return (
    <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col items-center text-center space-y-4">
      <div className={`w-24 h-24 rounded-full ${ShimmerStyle}`}></div>
      <div className={`h-5 w-3/4 rounded ${ShimmerStyle}`}></div>
      <div className={`h-4 w-1/2 rounded ${ShimmerStyle}`}></div>
      <div className="flex gap-4 w-full justify-center pt-2">
        <div className={`h-4 w-16 rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-16 rounded ${ShimmerStyle}`}></div>
      </div>
    </div>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm h-full">
      <div className={`h-48 w-full ${ShimmerStyle}`}></div>
      <div className="p-5 flex-1 space-y-4">
        <div className={`h-6 w-full rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-full rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-4/5 rounded ${ShimmerStyle}`}></div>
        <div className="pt-4 flex items-center justify-between mt-auto">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full ${ShimmerStyle}`}></div>
            <div className={`h-4 w-20 rounded ${ShimmerStyle}`}></div>
          </div>
          <div className={`h-4 w-16 rounded ${ShimmerStyle}`}></div>
        </div>
      </div>
    </div>
  );
}

export function CompanyCardSkeleton() {
  return (
    <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-start gap-4">
      <div className={`w-16 h-16 rounded-xl shrink-0 ${ShimmerStyle}`}></div>
      <div className="flex-1 space-y-3">
        <div className={`h-6 w-1/2 rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-1/3 rounded ${ShimmerStyle}`}></div>
        <div className={`h-4 w-full rounded ${ShimmerStyle}`}></div>
        <div className="flex gap-2 pt-2">
          <div className={`h-6 w-16 rounded-full ${ShimmerStyle}`}></div>
          <div className={`h-6 w-20 rounded-full ${ShimmerStyle}`}></div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div className="relative">
        <div className={`h-48 w-full rounded-2xl ${ShimmerStyle}`}></div>
        <div className="absolute -bottom-16 left-8 flex items-end gap-6">
          <div className={`w-32 h-32 rounded-full border-4 border-white dark:border-zinc-950 ${ShimmerStyle}`}></div>
          <div className="mb-4 space-y-2">
            <div className={`h-8 w-48 rounded ${ShimmerStyle}`}></div>
            <div className={`h-4 w-32 rounded ${ShimmerStyle}`}></div>
          </div>
        </div>
      </div>
      <div className="pt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-1 space-y-6">
          <div className={`h-40 w-full rounded-2xl ${ShimmerStyle}`}></div>
          <div className={`h-64 w-full rounded-2xl ${ShimmerStyle}`}></div>
        </div>
        <div className="col-span-1 md:col-span-2 space-y-6">
          <div className={`h-12 w-full rounded-2xl ${ShimmerStyle}`}></div>
          <div className="space-y-4">
            <QuestionCardSkeleton />
            <QuestionCardSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FullPageLoader({ message = "Loading..." }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 border border-zinc-200 dark:border-zinc-800"
      >
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 bg-blue-500 rounded-full blur-xl opacity-20 animate-pulse"></div>
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin relative z-10" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mt-2">
          {message}
        </h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Please wait a moment.
        </p>
      </motion.div>
    </div>
  );
}

export function ChatSidebarSkeleton() {
  return (
    <div className="w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full animate-pulse">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className={`h-6 w-1/3 rounded ${ShimmerStyle}`}></div>
        <div className={`h-10 w-full rounded-lg ${ShimmerStyle}`}></div>
      </div>
      <div className="flex-1 overflow-hidden p-2 space-y-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="p-3 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full shrink-0 ${ShimmerStyle}`}></div>
            <div className="flex-1 space-y-2">
              <div className={`h-4 w-1/2 rounded ${ShimmerStyle}`}></div>
              <div className={`h-3 w-3/4 rounded ${ShimmerStyle}`}></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatMessagesSkeleton() {
  return (
    <div className="flex-1 flex flex-col h-full animate-pulse">
      <div className="h-16 px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3 shrink-0">
        <div className={`w-8 h-8 rounded-full ${ShimmerStyle}`}></div>
        <div className="space-y-2">
          <div className={`h-4 w-32 rounded ${ShimmerStyle}`}></div>
          <div className={`h-3 w-16 rounded ${ShimmerStyle}`}></div>
        </div>
      </div>
      <div className="flex-1 p-6 space-y-6 overflow-hidden">
        {/* Left message */}
        <div className="flex justify-start">
          <div className={`w-2/3 h-16 rounded-2xl rounded-bl-none ${ShimmerStyle}`}></div>
        </div>
        {/* Right message */}
        <div className="flex justify-end">
          <div className={`w-1/2 h-12 rounded-2xl rounded-br-none ${ShimmerStyle}`}></div>
        </div>
        {/* Left message */}
        <div className="flex justify-start">
          <div className={`w-3/4 h-24 rounded-2xl rounded-bl-none ${ShimmerStyle}`}></div>
        </div>
        {/* Right message */}
        <div className="flex justify-end">
          <div className={`w-2/5 h-12 rounded-2xl rounded-br-none ${ShimmerStyle}`}></div>
        </div>
      </div>
      <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className={`h-12 w-full rounded-full ${ShimmerStyle}`}></div>
      </div>
    </div>
  );
}
