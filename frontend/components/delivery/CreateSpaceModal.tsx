'use client';

import { useState } from 'react';
import { 
  X, 
  Layers,
  Users,
  Lock,
  Globe,
  ChevronRight,
  ChevronLeft,
  Check,
  Plus,
  Mail
} from 'lucide-react';
import { cn } from '@/lib/utils';
import * as Dialog from '@radix-ui/react-dialog';

interface CreateSpaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = 'details' | 'members' | 'confirm';

const STEPS: { key: Step; label: string }[] = [
  { key: 'details', label: 'Space Details' },
  { key: 'members', label: 'Invite Members' },
  { key: 'confirm', label: 'Review' },
];

interface InvitedMember {
  email: string;
  role: 'admin' | 'member' | 'guest';
}

export function CreateSpaceModal({ open, onOpenChange }: CreateSpaceModalProps) {
  const [step, setStep] = useState<Step>('details');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitedMembers, setInvitedMembers] = useState<InvitedMember[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentStepIndex = STEPS.findIndex(s => s.key === step);

  const resetForm = () => {
    setStep('details');
    setName('');
    setDescription('');
    setIsPublic(false);
    setInviteEmail('');
    setInvitedMembers([]);
  };

  const goNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < STEPS.length) {
      setStep(STEPS[nextIndex].key);
    }
  };

  const goBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setStep(STEPS[prevIndex].key);
    }
  };

  const addMember = () => {
    if (inviteEmail && !invitedMembers.find(m => m.email === inviteEmail)) {
      setInvitedMembers([...invitedMembers, { email: inviteEmail, role: 'member' }]);
      setInviteEmail('');
    }
  };

  const removeMember = (email: string) => {
    setInvitedMembers(invitedMembers.filter(m => m.email !== email));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    // TODO: API call to create space
    console.log('Creating space:', {
      name,
      description,
      isPublic,
      invitedMembers
    });

    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsSubmitting(false);
    resetForm();
    onOpenChange(false);
  };

  const canProceed = () => {
    if (step === 'details') return name.trim().length > 0;
    return true;
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay 
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          style={{ animation: 'fadeIn 150ms ease' }}
        />
        <Dialog.Content 
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white shadow-2xl overflow-hidden"
          style={{ animation: 'scaleIn 150ms ease' }}
        >
          {/* Header */}
          <div 
            className="flex items-center justify-between px-6 py-4"
            style={{ 
              borderBottom: '1px solid var(--color-border)',
              background: 'var(--color-bg-muted)'
            }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ background: 'var(--color-status-completed-bg)' }}
              >
                <Layers className="w-5 h-5" style={{ color: 'var(--color-status-completed)' }} />
              </div>
              <Dialog.Title className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                Create New Space
              </Dialog.Title>
            </div>
            <Dialog.Close 
              className="p-2 rounded-lg transition-colors hover:bg-white"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          {/* Progress Steps */}
          <div 
            className="px-6 py-3 flex items-center gap-2"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            {STEPS.map((s, idx) => (
              <div key={s.key} className="flex items-center">
                <div className="flex items-center gap-2">
                  <div 
                    className={cn(
                      'w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors',
                      idx < currentStepIndex && 'bg-green-500 text-white',
                      idx === currentStepIndex && 'text-white',
                      idx > currentStepIndex && 'text-gray-400'
                    )}
                    style={{ 
                      background: idx < currentStepIndex 
                        ? 'var(--color-status-completed)' 
                        : idx === currentStepIndex 
                          ? 'var(--color-primary)' 
                          : 'var(--color-bg-muted)'
                    }}
                  >
                    {idx < currentStepIndex ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </div>
                  <span 
                    className={cn(
                      'text-sm font-medium',
                      idx === currentStepIndex ? 'text-primary' : 'text-gray-400'
                    )}
                    style={{ 
                      color: idx === currentStepIndex 
                        ? 'var(--color-text-primary)' 
                        : 'var(--color-text-muted)'
                    }}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <ChevronRight 
                    className="w-4 h-4 mx-2"
                    style={{ color: 'var(--color-text-muted)' }}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Content */}
          <div className="p-6 min-h-[300px]">
            {/* Step 1: Details */}
            {step === 'details' && (
              <div className="space-y-5">
                <div>
                  <label 
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Space name <span style={{ color: 'var(--color-status-hold)' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter space name..."
                    className="input"
                    autoFocus
                  />
                </div>

                <div>
                  <label 
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What's this space for?"
                    rows={3}
                    className="input resize-none"
                  />
                </div>

                <div>
                  <label 
                    className="block text-sm font-medium mb-3"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Visibility
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPublic(false)}
                      className={cn(
                        'p-4 rounded-lg text-left transition-all',
                        !isPublic && 'ring-2'
                      )}
                      style={{ 
                        border: '1px solid var(--color-border)',
                        background: !isPublic ? 'var(--color-primary-light)' : 'white',
                        ...((!isPublic) && { borderColor: 'var(--color-primary)' })
                      }}
                    >
                      <Lock 
                        className="w-5 h-5 mb-2"
                        style={{ color: !isPublic ? 'var(--color-primary)' : 'var(--color-text-muted)' }}
                      />
                      <p 
                        className="font-medium text-sm"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        Private
                      </p>
                      <p 
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        Only invited members can access
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPublic(true)}
                      className={cn(
                        'p-4 rounded-lg text-left transition-all',
                        isPublic && 'ring-2'
                      )}
                      style={{ 
                        border: '1px solid var(--color-border)',
                        background: isPublic ? 'var(--color-status-completed-bg)' : 'white',
                        ...(isPublic && { borderColor: 'var(--color-status-completed)' })
                      }}
                    >
                      <Globe 
                        className="w-5 h-5 mb-2"
                        style={{ color: isPublic ? 'var(--color-status-completed)' : 'var(--color-text-muted)' }}
                      />
                      <p 
                        className="font-medium text-sm"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        Public
                      </p>
                      <p 
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        All organization members can view
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Invite Members */}
            {step === 'members' && (
              <div className="space-y-5">
                <div>
                  <label 
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <Mail className="w-4 h-4 inline mr-1.5" />
                    Invite by email
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="colleague@company.com"
                      className="input flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addMember();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={addMember}
                      className="btn btn-primary"
                    >
                      <Plus className="w-4 h-4" />
                      Add
                    </button>
                  </div>
                </div>

                {/* Invited Members List */}
                {invitedMembers.length > 0 && (
                  <div 
                    className="rounded-lg overflow-hidden"
                    style={{ border: '1px solid var(--color-border)' }}
                  >
                    <div 
                      className="px-4 py-2 text-xs font-semibold uppercase"
                      style={{ 
                        background: 'var(--color-bg-muted)',
                        color: 'var(--color-text-muted)'
                      }}
                    >
                      Pending Invites ({invitedMembers.length})
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--color-border-light)' }}>
                      {invitedMembers.map((member) => (
                        <div 
                          key={member.email}
                          className="px-4 py-3 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold"
                              style={{ background: 'var(--color-primary)', color: 'white' }}
                            >
                              {member.email[0].toUpperCase()}
                            </div>
                            <span 
                              className="text-sm"
                              style={{ color: 'var(--color-text-primary)' }}
                            >
                              {member.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={member.role}
                              onChange={(e) => {
                                setInvitedMembers(invitedMembers.map(m => 
                                  m.email === member.email 
                                    ? { ...m, role: e.target.value as 'admin' | 'member' | 'guest' }
                                    : m
                                ));
                              }}
                              className="input h-8 text-sm w-auto"
                            >
                              <option value="admin">Admin</option>
                              <option value="member">Member</option>
                              <option value="guest">Guest</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeMember(member.email)}
                              className="p-1 rounded hover:bg-gray-100"
                              style={{ color: 'var(--color-status-hold)' }}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {invitedMembers.length === 0 && (
                  <div 
                    className="text-center py-8 rounded-lg"
                    style={{ 
                      background: 'var(--color-bg-muted)',
                      border: '1px dashed var(--color-border)'
                    }}
                  >
                    <Users 
                      className="w-10 h-10 mx-auto mb-2"
                      style={{ color: 'var(--color-text-muted)' }}
                    />
                    <p 
                      className="text-sm"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      No members invited yet. You can skip this step and invite later.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Review */}
            {step === 'confirm' && (
              <div className="space-y-5">
                <div 
                  className="p-4 rounded-lg"
                  style={{ background: 'var(--color-bg-muted)' }}
                >
                  <h3 
                    className="text-sm font-semibold mb-3"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Space Summary
                  </h3>
                  <dl className="space-y-2">
                    <div className="flex justify-between">
                      <dt className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Name</dt>
                      <dd className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{name}</dd>
                    </div>
                    {description && (
                      <div className="flex justify-between">
                        <dt className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Description</dt>
                        <dd className="text-sm text-right max-w-[200px] truncate" style={{ color: 'var(--color-text-primary)' }}>{description}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Visibility</dt>
                      <dd className="flex items-center gap-1.5 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        {isPublic ? (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            Public
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Private
                          </>
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Invites</dt>
                      <dd className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        {invitedMembers.length} member{invitedMembers.length !== 1 ? 's' : ''}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div 
                  className="p-4 rounded-lg"
                  style={{ 
                    background: 'var(--color-status-completed-bg)',
                    border: '1px solid var(--color-status-completed)'
                  }}
                >
                  <p 
                    className="text-sm"
                    style={{ color: 'var(--color-status-completed)' }}
                  >
                    <Check className="w-4 h-4 inline mr-1.5" />
                    Your space is ready to be created. Click &quot;Create Space&quot; to proceed.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div 
            className="flex items-center justify-between px-6 py-4"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <div>
              {step !== 'details' && (
                <button
                  type="button"
                  onClick={goBack}
                  className="btn btn-ghost"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Dialog.Close className="btn btn-secondary">
                Cancel
              </Dialog.Close>
              
              {step === 'confirm' ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="btn btn-primary"
                >
                  {isSubmitting ? 'Creating...' : 'Create Space'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canProceed()}
                  className="btn btn-primary"
                >
                  {step === 'members' ? 'Review' : 'Next'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
