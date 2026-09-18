package com.swr.swrbackend.reference.Iservice;

import com.swr.swrbackend.reference.model.QualityTestMasterAddRequest;
import com.swr.swrbackend.reference.model.QualityTestMasterAddResult;

public interface QualityTestMasterService {
    QualityTestMasterAddResult add(QualityTestMasterAddRequest request);
}
