"""Cross-check the scenario inputs against the numbered primary tables."""
import pytest

from atlas_etl import build as b


@pytest.fixture(scope='module')
def atlas():
    return b.build()


def test_te_and_cf_belong_to_one_observation(atlas):
    mixed = {row['id']: row for row in atlas['fig3'] if row['sample'] == 'te_with_cf'}
    assert len(mixed) == 6
    row = mixed['HL-heindryckx2014-011']
    assert (row['value'], row['te_only_pct'], row['cf_values_pct']) == (11.3, 7.8, [14.8])
    assert [round(mixed[k]['te_only_pct'], 2) for k in sorted(mixed)] == [40.22, 27.84, 60.87, 28.37, 8.80, 7.80]
    assert [p['id'] for p in atlas['model']['p_eupl']] == ['E70', 'E50', 'E30']
    assert all('age' not in p for p in atlas['model']['p_eupl'])


def test_spath_participants_are_not_inferred_from_order(atlas):
    records = {row['id']: row for row in atlas['fig3'] if row['pub'] == 'spath2021'}
    nd = [row for row in records.values() if row['variant'] == 'm.8993T>G' and row['sample'] == 'te_biopsy']
    assert len(nd) == 15
    assert all(row['maternal_status'] == 'unresolved' and not row.get('participant_id') for row in nd)
    patient_c = [row for row in records.values() if row.get('participant_id') == 'spath2021-C']
    assert len(patient_c) == 8
    assert all(row['maternal_status'] == 'not_detected' for row in patient_c)
    assert records['HL-spath2021-013']['source_locator'] == 'Supplemental Table 3, patient D, sample 9'
    assert records['HL-spath2021-013']['maternal_status'] == 'detected'
