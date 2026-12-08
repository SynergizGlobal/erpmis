package com.er.erbackend.config;

import jakarta.annotation.PostConstruct;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "boq")
public class BoqProperties {
    private String tessdataPath;
    private String ocrLanguage = "eng";
    private int renderDpi = 300;
    
    // FORCED DEFAULT: Using your exact downloads path
    private String fileRoot = "C:/Users/Abhishek Singh/Downloads/erpmis/erpmis/Storage";
    
    private String loaDocumentTypes = "agreement boq,variation";
    private String scheduleGDocumentTypes = "schedule g,schedule g1";

    @PostConstruct
    public void logPaths() {
        System.out.println(">>> BOQ PROPERTIES LOADED <<<");
        System.out.println(">>> boq.file-root is set to: " + fileRoot);
        System.out.println(">>> boq.tessdata-path is set to: " + tessdataPath);
    }

    public String getTessdataPath() { return tessdataPath; }
    public void setTessdataPath(String v) { this.tessdataPath = v; }
    public String getOcrLanguage() { return ocrLanguage; }
    public void setOcrLanguage(String v) { this.ocrLanguage = v; }
    public int getRenderDpi() { return renderDpi; }
    public void setRenderDpi(int v) { this.renderDpi = v; }
    public String getFileRoot() { return fileRoot; }
    public void setFileRoot(String v) { this.fileRoot = v; }
    public String getLoaDocumentTypes() { return loaDocumentTypes; }
    public void setLoaDocumentTypes(String v) { this.loaDocumentTypes = v; }
    public String getScheduleGDocumentTypes() { return scheduleGDocumentTypes; }
    public void setScheduleGDocumentTypes(String v) { this.scheduleGDocumentTypes = v; }
}