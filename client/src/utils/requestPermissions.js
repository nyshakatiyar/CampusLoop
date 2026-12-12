const participantId = (participant) => {
  const id = participant && typeof participant === 'object'
    ? participant.id ?? participant._id
    : participant;
  return id == null ? '' : String(id);
};

export const getRequestActionPermissions = (exchangeRequest, direction, user) => {
  const currentUserId = participantId(user?.id ?? user?._id);
  const isOwner = Boolean(currentUserId) &&
    participantId(exchangeRequest.owner) === currentUserId;
  const isRequester = Boolean(currentUserId) &&
    participantId(exchangeRequest.requester) === currentUserId;
  const canManageIncoming = direction === 'incoming' && isOwner;
  const canManageOutgoing = direction === 'outgoing' && isRequester;
  const pending = exchangeRequest.status === 'PENDING';
  const accepted = exchangeRequest.status === 'ACCEPTED';

  return {
    canAccept: pending && canManageIncoming,
    canReject: pending && canManageIncoming,
    canCancel: (pending && canManageOutgoing) ||
      (accepted && (canManageOutgoing || canManageIncoming)),
    canComplete: accepted && canManageIncoming,
  };
};
