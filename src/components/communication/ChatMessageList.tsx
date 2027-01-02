import React, { useLayoutEffect, useRef } from "react";
import {
  Loader2,
  MessageCircle,
  FileText,
  Download,
  Check,
  CheckCheck,
} from "lucide-react";
import type { TeamMessage } from "@/types/communication";
import { formatMessageTime, formatMessageDateHeader } from "./types";

interface ChatMessageListProps {
  messages: TeamMessage[];
  isLoadingHistory: boolean;
  currentUserId?: string;
  currentUserName?: string;
  currentUserRole?: string;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  hasMoreOlder?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  isLoadingHistory,
  currentUserId,
  currentUserName,
  messagesEndRef,
  hasMoreOlder = false,
  isLoadingOlder = false,
  onLoadOlder,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevScrollHeightRef = useRef<number>(0);
  const prevScrollTopRef = useRef<number>(0);
  const shouldPreserveScrollRef = useRef<boolean>(false);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || !onLoadOlder || !hasMoreOlder || isLoadingOlder || isLoadingHistory) {
      return;
    }
    if (el.scrollTop <= 80) {
      prevScrollHeightRef.current = el.scrollHeight;
      prevScrollTopRef.current = el.scrollTop;
      shouldPreserveScrollRef.current = true;
      onLoadOlder();
    }
  };

  useLayoutEffect(() => {
    if (!shouldPreserveScrollRef.current || isLoadingOlder) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const heightDiff = el.scrollHeight - prevScrollHeightRef.current;
    if (heightDiff > 0) {
      el.scrollTop = prevScrollTopRef.current + heightDiff;
    }
    shouldPreserveScrollRef.current = false;
  }, [messages, isLoadingOlder]);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4"
    >
      {isLoadingHistory ? (
        <div className="flex flex-col items-center justify-center h-full text-xs text-gray-400">
          <Loader2 className="animate-spin h-6 w-6 text-blue-500 mb-2" />
          Loading message history...
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center p-6 text-gray-400">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
            <MessageCircle className="h-6 w-6 text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-700">No messages yet</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            Start the conversation by sending a message below.
          </p>
        </div>
      ) : (
        <>
          {isLoadingOlder && (
            <div className="flex items-center justify-center py-2 text-xs text-slate-400 gap-2">
              <Loader2 className="animate-spin h-4 w-4 text-blue-500" />
              <span>Loading older messages...</span>
            </div>
          )}
          {messages.map((msg, index) => {
          const isCustomerChat = msg.channelType === "customer";
          const isCustomerMsg = isCustomerChat && msg.senderType === "customer";

          const isActuallyMe = Boolean(
            msg.isOptimistic ||
            (currentUserId && msg.senderId && msg.senderId === currentUserId) ||
            (currentUserName &&
              msg.senderName &&
              msg.senderName.trim().toLowerCase() === currentUserName.trim().toLowerCase())
          );

          // All staff messages in customer chat come from our side (right side).
          // In team chat, only messages from current user come from our side.
          const isFromOurSide = isCustomerChat
            ? !isCustomerMsg
            : isActuallyMe;

          const prevMsg = messages[index - 1];
          const showDateHeader =
            !prevMsg ||
            formatMessageDateHeader(prevMsg.createdAt) !==
              formatMessageDateHeader(msg.createdAt);

          const isRead =
            msg.isReadByCustomer ||
            (msg.readBy && msg.readBy.length > 0) ||
            false;

          return (
            <React.Fragment key={msg._id || index}>
              {showDateHeader && (
                <div className="flex justify-center my-3">
                  <span className="bg-slate-200/80 text-slate-600 text-[10px] font-semibold px-3 py-0.5 rounded-full shadow-2xs">
                    {formatMessageDateHeader(msg.createdAt)}
                  </span>
                </div>
              )}

              <div
                className={`flex flex-col ${
                  isFromOurSide ? "items-end" : "items-start"
                }`}
              >
                {/* Small sender indication */}
                {isFromOurSide ? (
                  <div className="flex items-center gap-1.5 mb-1 pr-1">
                    {isActuallyMe ? (
                      <span className="text-xs text-slate-400 font-medium">You</span>
                    ) : (
                      <span className="text-xs text-slate-500 font-medium">
                        {msg.senderName || "Other Employee"}
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({msg.senderRole || (msg.senderType === "admin" ? "Admin" : "Accounts")})
                        </span>
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 mb-1 pl-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {msg.senderName || "Customer"}
                    </span>
                    {msg.senderRole && (
                      <span className="text-[10px] text-slate-400">
                        • {msg.senderRole}
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-2xs ${
                    isFromOurSide
                      ? "bg-[#1D51A4] text-white rounded-br-xs"
                      : "bg-white text-slate-800 border border-gray-100 rounded-bl-xs"
                  }`}
                >
                  {/* Text Content */}
                  {msg.content && (
                    <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  )}

                  {/* Attachments List */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {msg.attachments.map((att, attIdx) => {
                        const isImg = att.type?.startsWith("image/");
                        if (isImg) {
                          return (
                            <a
                              key={attIdx}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block rounded-lg overflow-hidden border border-black/10 max-w-60"
                            >
                              <img
                                src={att.url}
                                alt={att.name}
                                className="w-full h-auto max-h-48 object-cover hover:opacity-90 transition-opacity"
                              />
                            </a>
                          );
                        }

                        return (
                          <a
                            key={attIdx}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-colors ${
                              isFromOurSide
                                ? "bg-blue-600/60 text-white hover:bg-blue-600/80"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            <FileText size={16} className="shrink-0" />
                            <span className="truncate flex-1 font-medium">
                              {att.name}
                            </span>
                            <Download size={14} className="shrink-0 opacity-70" />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {/* Message Footer: Timestamp & Read receipts */}
                  <div
                    className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                      isFromOurSide ? "text-blue-100" : "text-slate-400"
                    }`}
                  >
                    <span>{formatMessageTime(msg.createdAt)}</span>
                    {isFromOurSide && (
                      <span>
                        {msg.status === "pending" ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : isRead ? (
                          <CheckCheck size={13} className="text-white" />
                        ) : (
                          <Check size={13} className="text-blue-200" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
        </>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessageList;
