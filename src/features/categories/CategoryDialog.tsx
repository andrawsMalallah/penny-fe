import { useState } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { ExpenseCategory } from '../../api/types';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { useSaving } from '../../utils/useSaving';
import { IconPicker } from './IconPicker';

interface CategoryDialogProps {
  /** The category to edit, or null for a new one. */
  category: ExpenseCategory | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export function CategoryDialog({ category, onClose, onSaved }: CategoryDialogProps) {
  const { t, language } = useI18n();
  const { showNotice } = useNotice();
  const saving = useSaving();
  const [nameEn, setNameEn] = useState(category?.name_en ?? '');
  const [nameAr, setNameAr] = useState(category?.name_ar ?? '');
  const [icon, setIcon] = useState(category?.icon ?? '');

  const submit = () => {
    if (!nameEn.trim() && !nameAr.trim()) {
      saving.setError(new Error(t.accounts.atLeastOneCategoryName));
      return;
    }
    return saving.save(async () => {
      const payload = { name_en: nameEn.trim(), name_ar: nameAr.trim(), icon };
      if (category) await accountsApi.updateCategory(category.id, payload);
      else await accountsApi.createCategory(payload);
      await onSaved();
      onClose();
      showNotice(category ? t.notices.saved : t.notices.added.category);
    });
  };

  const nameFields = [
    <FormField
      key="en" id="category-name-en" label={t.accounts.nameEn} dir="ltr" maxLength={100}
      value={nameEn} onValueChange={setNameEn} error={saving.fieldErrors.name_en?.[0]}
    />,
    <FormField
      key="ar" id="category-name-ar" label={t.accounts.nameAr} dir="rtl" maxLength={100}
      value={nameAr} onValueChange={setNameAr} error={saving.fieldErrors.name_ar?.[0]}
    />,
  ];

  return (
    <FormDialog
      title={category ? t.accounts.editCategory : t.accounts.newCategory}
      size="sm"
      saving={saving}
      onSubmit={submit}
      onClose={onClose}
    >
      {/* One name is enough, so the one in the user's own language comes first. */}
      {language === 'ar' ? nameFields.reverse() : nameFields}
      <p className="text-sm text-muted">{t.accounts.atLeastOneCategoryName}</p>
      <IconPicker
        name={language === 'ar' ? nameAr || nameEn : nameEn || nameAr}
        value={icon} onChange={setIcon}
      />
    </FormDialog>
  );
}
