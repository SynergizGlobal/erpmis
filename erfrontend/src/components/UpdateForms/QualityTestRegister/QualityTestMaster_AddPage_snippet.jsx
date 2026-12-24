// ---- In the Quality Test Master page (/swrpmis/updateforms/quality-test-master) ----
// Names below (setShowAddModal, fetchTests, form setters) are placeholders:
// use whatever your page already calls them.
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

const [searchParams] = useSearchParams();
const fromObligation = searchParams.get('source') === 'obligation';

// 1) On load: if opened from the obligation wizard, open the Add Test form
//    and pre-fill it from the URL.
useEffect(() => {
  if (searchParams.get('openAdd') !== '1') return;
  const scope = searchParams.get('scope');
  setFormValues((prev) => ({
    ...prev,
    // Non-Material scopes (WORK_ACTIVITY / STRUCTURE / LOCATION / OTHER) are
    // stored in the same Material/Group field the wizard looks up by.
    material: scope === 'MATERIAL' ? searchParams.get('materialName') || prev.material : scope,
    materialCode: scope === 'MATERIAL' ? searchParams.get('materialCode') || '' : '',
  }));
  setShowAddModal(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

// 2) After a successful save of a NEW test:
const afterSave = (saved) => {
  fetchTests();                                   // refresh this list as usual
  if (fromObligation) {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('quality-test-master');
      ch.postMessage({ type: 'created', id: saved.id });
      ch.close();
    }
    window.close();                               // close this tab -> back to the wizard tab
  }
};