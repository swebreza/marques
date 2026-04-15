'use client';

import { useState } from 'react';

interface RoleSelectorProps {
  onRoleSelected: (role: string) => void;
}

const COMMON_ROLES = [
  'Software Engineer',
  'Senior Software Engineer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'Data Engineer',
  'Product Manager',
  'Project Manager',
  'DevOps Engineer',
  'QA Engineer',
  'UI/UX Designer',
  'Machine Learning Engineer',
  'Cloud Architect',
];

export default function RoleSelector({ onRoleSelected }: RoleSelectorProps) {
  const [selectedRole, setSelectedRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const role = useCustom ? customRole.trim() : selectedRole;
    if (role) {
      onRoleSelected(role);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full mb-4">
            <span className="text-3xl">💼</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Select Your Role
          </h2>
          <p className="text-gray-600 text-lg">
            Choose job role you are applying for. We will generate relevant interview questions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {!useCustom ? (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Select Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full px-5 py-3 text-lg border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white hover:border-blue-400"
                required
              >
                <option value="">-- Select a role --</option>
                {COMMON_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Enter Custom Role
              </label>
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="e.g., Senior Python Developer"
                className="w-full px-5 py-3 text-lg border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                required
              />
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => setUseCustom(!useCustom)}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              {useCustom ? '← Select from list' : 'Or enter custom role →'}
            </button>
          </div>

          <button
            type="submit"
            disabled={(!useCustom && !selectedRole) || (useCustom && !customRole.trim())}
            className={`
              w-full px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 transform
              ${
                (!useCustom && selectedRole) || (useCustom && customRole.trim())
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}

