package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.MaterialMaster;

public interface MaterialMasterService {
    List<MaterialMaster> getAllMaterials();
    MaterialMaster addMaterial(MaterialMaster detail);
    MaterialMaster updateMaterial(MaterialMaster detail);
    boolean deleteMaterial(String materialCode);
	MaterialMaster getMaterial(String materialCode);
}
