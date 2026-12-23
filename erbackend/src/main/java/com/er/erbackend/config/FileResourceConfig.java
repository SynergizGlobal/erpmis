package com.er.erbackend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.er.erbackend.common.CommonConstants;
import com.er.erbackend.common.CommonConstants2;

@Configuration
public class FileResourceConfig implements WebMvcConfigurer {
	
	@Value("${design.folder.path}")
	private String designFolderPath;
	
	
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/DESIGN_UPLOADED_FILES/**")
                .addResourceLocations(
                    "file:" + CommonConstants.DESIGN_UPLOADED_FILE_SAVING_PATH + "/"
                );
                registry.addResourceHandler("/DESIGN_REVISION_FILES/**")
                .addResourceLocations(
                    "file:" + CommonConstants.DESIGN_REVISION_FILES + "/"
                );
                registry.addResourceHandler("/DESIGN_STATUS_FILES/**")
                .addResourceLocations("file:" + designFolderPath + "/DESIGN_STATUS_FILES/"
                );
                registry.addResourceHandler("/DESIGN_STATUS_DOCUMENTS/**")
                .addResourceLocations("file:" + designFolderPath + "/DESIGN_STATUS_DOCUMENTS/"
                 );

                registry.addResourceHandler("/P6_FILES/**")
                .addResourceLocations(
                    "file:" + CommonConstants2.P6_FILE_SAVING_PATH + "/"
                );
                
                registry.addResourceHandler("/TEMPLATE_FILES/**")
                .addResourceLocations(
                        "file:/" + CommonConstants.TEMPLATE_FILEPATH + "/"
                );

                 registry.addResourceHandler("/TEMPLATES_OLD/**")
                .addResourceLocations(
                		"file:" + CommonConstants.TEMPLATE_OLD_FILEPATH + "/"
                  );
                 registry.addResourceHandler("/CONTRACT_FILES/**")
                 .addResourceLocations(
                     "file:" + CommonConstants.CONTRACT_FILE_SAVING_PATH + "/"
                 );
                 registry.addResourceHandler("/ISSUE_FILES/**")
                 .addResourceLocations(
                     "file:" + CommonConstants2.ISSUE_FILE_SAVING_PATH
                 );
                 registry.addResourceHandler("/STRUCTURE_FILES/**")
                 .addResourceLocations(
                     "file:" + CommonConstants2.STRUCTURE_FILES	
                 );
                 registry.addResourceHandler("/QUALITY_INSPECTION_FILES/**")
                 .addResourceLocations(
                     "file:" + CommonConstants.QUALITY_INSPECTION_FILES + "/"
                 );
    }

}

