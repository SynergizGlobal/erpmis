package com.swr.swrbackend.DTO;

import java.util.List;

public class FilterResultDTO {  
	 private String filter_id; 
    private String filter_label_name;
    private List<OverviewDashboard> filter;

    public FilterResultDTO(String filter_label_name, List<OverviewDashboard> filter) {
        this.filter_label_name = filter_label_name;
        this.filter = filter;
    }

    public String getFilter_label_name() { return filter_label_name; }
    public void setFilter_label_name(String filter_label_name) { this.filter_label_name = filter_label_name; }

    public List<OverviewDashboard> getFilter() { return filter; }
    public void setFilter(List<OverviewDashboard> filter) { this.filter = filter; }
}
