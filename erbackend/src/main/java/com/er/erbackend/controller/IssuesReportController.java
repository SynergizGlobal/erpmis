package com.er.erbackend.controller;

import java.io.File;
import java.io.FileNotFoundException;
import java.math.BigInteger;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.docx4j.wml.BooleanDefaultTrue;
import org.docx4j.wml.Br;
import org.docx4j.wml.CTBorder;
import org.docx4j.wml.CTSettings;
import org.docx4j.wml.CTShd;
import org.docx4j.wml.CTTblLayoutType;
import org.docx4j.wml.CTVerticalJc;
import org.docx4j.wml.Color;
import org.docx4j.wml.Drawing;
import org.docx4j.wml.FldChar;
import org.docx4j.wml.FooterReference;
import org.docx4j.wml.Ftr;
import org.docx4j.wml.Hdr;
import org.docx4j.wml.HdrFtrRef;
import org.docx4j.wml.HeaderReference;
import org.docx4j.wml.HpsMeasure;
import org.docx4j.wml.Jc;
import org.docx4j.wml.JcEnumeration;
import org.docx4j.wml.ObjectFactory;
import org.docx4j.wml.P;
import org.docx4j.wml.PPr;
import org.docx4j.wml.R;
import org.docx4j.wml.RFonts;
import org.docx4j.wml.RPr;
import org.docx4j.wml.STBorder;
import org.docx4j.wml.STBrType;
import org.docx4j.wml.STFldCharType;
import org.docx4j.wml.STHint;
import org.docx4j.wml.STPageOrientation;
import org.docx4j.wml.STTblLayoutType;
import org.docx4j.wml.STVerticalJc;
import org.docx4j.wml.SectPr;
import org.docx4j.wml.Tbl;
import org.docx4j.wml.TblPr;
import org.docx4j.wml.TblWidth;
import org.docx4j.wml.Tc;
import org.docx4j.wml.TcPr;
import org.docx4j.wml.Text;
import org.docx4j.wml.Tr;
import org.docx4j.wml.U;
import org.docx4j.wml.UnderlineEnumeration;
import org.docx4j.wml.PPrBase.Spacing;
import org.docx4j.wml.SectPr.PgSz;
import org.docx4j.wml.TcPrInner.TcBorders;
import org.docx4j.Docx4jProperties;
import org.docx4j.dml.wordprocessingDrawing.Inline;
import org.docx4j.jaxb.Context;
import org.apache.commons.lang3.StringUtils;
import org.apache.log4j.Logger;
import org.apache.tomcat.util.http.fileupload.ByteArrayOutputStream;
import org.docx4j.model.structure.PageDimensions;
import org.docx4j.model.structure.PageSizePaper;
import org.docx4j.model.structure.SectionWrapper;
import org.docx4j.openpackaging.exceptions.InvalidFormatException;
import org.docx4j.openpackaging.packages.WordprocessingMLPackage;
import org.docx4j.openpackaging.parts.DocPropsCorePart;
import org.docx4j.openpackaging.parts.DocPropsExtendedPart;
import org.docx4j.openpackaging.parts.Part;
import org.docx4j.openpackaging.parts.WordprocessingML.BinaryPartAbstractImage;
import org.docx4j.openpackaging.parts.WordprocessingML.DocumentSettingsPart;
import org.docx4j.openpackaging.parts.WordprocessingML.FooterPart;
import org.docx4j.openpackaging.parts.WordprocessingML.HeaderPart;
import org.docx4j.openpackaging.parts.WordprocessingML.MainDocumentPart;
import org.docx4j.relationships.Relationship;
import org.docx4j.utils.BufferUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;

import com.er.erbackend.DTO.Issue;
import com.er.erbackend.common.CommonConstants2;
import com.er.erbackend.common.DocxTableCreation;
import com.er.erbackend.entity.User;
import com.er.erbackend.service.IssueService;
import com.er.erbackend.service.IssuesReportService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/issues-report")
public class IssuesReportController {

    public static Logger logger = Logger.getLogger(IssuesReportController.class);

    @Autowired
    private IssuesReportService issueService;
    
    @Value("${storage.base.path}")
    private String storageBasePath;
    
    
    @PostMapping(
    	    value = "/getHodList",
    	    produces = MediaType.APPLICATION_JSON_VALUE
    	)
    public ResponseEntity<List<Issue>> getHODListInIssuesReport(@RequestBody(required = false) Issue obj) {
    	    try {
    	    	  if (obj == null) obj = new Issue();// NO session user
    	        List<Issue> hodList = issueService.getHODListInIssuesReport(obj);
    	        return ResponseEntity.ok(hodList);
    	    } catch (Exception e) {
    	        logger.error("getHODListInIssuesReport", e);
    	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
    	    }
    	}


    @PostMapping(
    	    value = "/getContractList",
    	    produces = MediaType.APPLICATION_JSON_VALUE
    	)
    	public ResponseEntity<List<Issue>> getContractsListInIssuesReport(
    	        @RequestBody(required = false) Issue request,
    	        HttpSession session) {

    	    try {
    	        User user = (User) session.getAttribute("user");

    	        if (user == null) {
    	            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    	        }

    	        String role = user.getUserRoleNameFk() != null
    	                ? user.getUserRoleNameFk().trim()
    	                : "";

    	        String userType = user.getUserTypeFk() != null
    	                ? user.getUserTypeFk().trim()
    	                : "";

    	        boolean fullAccess =
    	                "IT Admin".equalsIgnoreCase(role)
    	                || "CAO".equalsIgnoreCase(userType);

    	        Issue obj = (request != null) ? request : new Issue();

    	        // Preserve existing behavior: exclude Closed issues
    	        obj.setStatus_fk("Closed");

    	        List<Issue> contractList =
    	                issueService.getContractsListInIssuesReport(
    	                        obj,
    	                        user.getUserId(),
    	                        fullAccess
    	                );

    	        return ResponseEntity.ok(contractList);

    	    } catch (Exception e) {
    	        logger.error("getContractsListInIssuesReport", e);
    	        return ResponseEntity.status(
    	                HttpStatus.INTERNAL_SERVER_ERROR
    	        ).build();
    	    }
    	}
	/* ==========================================
	   STATUS LIST
	   ========================================== */
	@PostMapping("/status-list")
	public ResponseEntity<List<Issue>> getStatusList(@RequestBody Issue obj) {
	    try {
	        List<Issue> list = issueService.getStatusListInIssuesReport(obj);
	        return ResponseEntity.ok(list);
	    } catch (Exception e) {
	        logger.error("getStatusList error", e);
	        return ResponseEntity.internalServerError().build();
	    }
	}

	/* ==========================================
	   LOCATION LIST
	   ========================================== */
	@PostMapping("/location-list")
	public ResponseEntity<List<Issue>> getLocationList(@RequestBody Issue obj) {
	    try {
	        List<Issue> list = issueService.getLocationsListInIssuesReport(obj);
	        return ResponseEntity.ok(list);
	    } catch (Exception e) {
	        logger.error("getLocationList error", e);
	        return ResponseEntity.internalServerError().build();
	    }
	}

	/* ==========================================
	   CATEGORY LIST
	   ========================================== */
	@PostMapping("/category-list")
	public ResponseEntity<List<Issue>> getCategoryList(@RequestBody Issue obj) {
	    try {
	        List<Issue> list = issueService.getCategoriesListInIssuesReport(obj);
	        return ResponseEntity.ok(list);
	    } catch (Exception e) {
	        logger.error("getCategoryList error", e);
	        return ResponseEntity.internalServerError().build();
	    }
	}

	/* ==========================================
	   TITLES LIST
	   ========================================== */
	@PostMapping("/title-list")
	public ResponseEntity<List<Issue>> getTitleList(@RequestBody Issue obj) {
	    try {
	        List<Issue> list = issueService.getTitlesListInIssuesReport(obj);
	        return ResponseEntity.ok(list);
	    } catch (Exception e) {
	        logger.error("getTitleList error", e);
	        return ResponseEntity.internalServerError().build();
	    }
	}

    @PostMapping("/generate-pending")
    public ResponseEntity<byte[]> generatePendingIssuesReport(
            @RequestBody Issue obj,
            HttpSession session
    ) {
        try {

            obj.setStatus_fk("Closed");
            System.out.println("Contract: " + obj.getContract_id_fk());
            System.out.println("Work: " + obj.getWork_id_fk());
            System.out.println("Status: " + obj.getStatus_fk());

            Map<String, Map<String, List<Issue>>> pendingIssues =
                    issueService.getPendingIssues(obj);

            // Create DOCX
            WordprocessingMLPackage wordMLPackage =
                    WordprocessingMLPackage.createPackage(PageSizePaper.A4, true);

            MainDocumentPart mp = wordMLPackage.getMainDocumentPart();
            ObjectFactory factory = Context.getWmlObjectFactory();

            // Your existing utility
            DocxTableCreation.createTableForPendingIssuesReport(
                    wordMLPackage, mp, factory, pendingIssues
            );

            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            wordMLPackage.save(bos);

            byte[] fileBytes = bos.toByteArray();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(
                    MediaType.parseMediaType(
                            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    )
            );
            headers.setContentDisposition(
                    ContentDisposition.attachment()
                            .filename("Pending_Issues_Report.docx")
                            .build()
            );
            System.out.println("Status sent: " + obj.getStatus_fk());
            System.out.println("Pending Issues Map Size: " + pendingIssues.size());

            return new ResponseEntity<>(fileBytes, headers, HttpStatus.OK);

        } catch (Exception e) {
            logger.error("generatePendingIssuesReport", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

	/**
	 * Creates a WordprocessingMLPackage, using default page size and orientation.
	 * From 2.7.1, these are read from docx4j.properties, or if not found, default
	 * to A4 portrait.
	 * 
	 * The WordprocessingMLPackage contains a MainDocumentPart (with content), 
	 * Styles part, DocPropsCorePart part, and DocPropsExtendedPart.
	 */
	public static WordprocessingMLPackage createPackage() throws InvalidFormatException {

		String papersize = Docx4jProperties.getProperties().getProperty("docx4j.PageSize", "A4");
		logger.info("Using paper size: " + papersize);

		String landscapeString = Docx4jProperties.getProperties().getProperty("docx4j.PageOrientationLandscape",
				"false");
		boolean landscape = Boolean.parseBoolean(landscapeString);
		logger.info("Landscape orientation: " + landscape);

		return createPackage(PageSizePaper.valueOf(papersize), landscape);
	}

	/**
	 * Creates a WordprocessingMLPackage, containing a MainDocumentPart (with content), 
	 * Styles part, DocPropsCorePart part, and DocPropsExtendedPart.
	 * 
	 * The content contains sectPr specifying paper size and orientation.
	 * 
	 * @param sz
	 * @param landscape
	 * @return
	 * @throws InvalidFormatException
	 */
	public static WordprocessingMLPackage createPackage(PageSizePaper sz, boolean landscape)
			throws InvalidFormatException {

		// Create a package
		WordprocessingMLPackage wmlPack = new WordprocessingMLPackage();

		// Create main document part
		MainDocumentPart wordDocumentPart = new MainDocumentPart();

		// Create main document part content
		org.docx4j.wml.ObjectFactory factory = Context.getWmlObjectFactory();
		org.docx4j.wml.Body body = factory.createBody();
		org.docx4j.wml.Document wmlDocumentEl = factory.createDocument();

		wmlDocumentEl.setBody(body);

		// Create a basic sectPr using our Page model
		PageDimensions page = new PageDimensions();
		page.setPgSize(sz, landscape);

		SectPr sectPr = factory.createSectPr();
		body.setSectPr(sectPr);
		sectPr.setPgSz(page.getPgSz());
		sectPr.setPgMar(page.getPgMar());

		// Put the content in the part
		wordDocumentPart.setJaxbElement(wmlDocumentEl);

		// Add the main document part to the package relationships
		// (creating it if necessary)
		wmlPack.addTargetPart(wordDocumentPart);

		// Create a styles part
		Part stylesPart = new org.docx4j.openpackaging.parts.WordprocessingML.StyleDefinitionsPart();
		try {
			((org.docx4j.openpackaging.parts.WordprocessingML.StyleDefinitionsPart) stylesPart)
					.unmarshalDefaultStyles();

			// Add the styles part to the main document part relationships
			// (creating it if necessary)
			wordDocumentPart.addTargetPart(stylesPart); // NB - add it to main doc part, not package!			

		} catch (Exception e) {
			// TODO: handle exception
			//e.printStackTrace();	
			logger.error(e.getMessage(), e);
		}

		// Metadata: docx4j 2.7.1 can populate some of this from docx4j.properties
		// See SaveToZipFile
		DocPropsCorePart core = new DocPropsCorePart();
		org.docx4j.docProps.core.ObjectFactory coreFactory = new org.docx4j.docProps.core.ObjectFactory();
		core.setJaxbElement(coreFactory.createCoreProperties());
		wmlPack.addTargetPart(core);

		DocPropsExtendedPart app = new DocPropsExtendedPart();
		org.docx4j.docProps.extended.ObjectFactory extFactory = new org.docx4j.docProps.extended.ObjectFactory();
		app.setJaxbElement(extFactory.createProperties());
		wmlPack.addTargetPart(app);

		// DocumentSettingsPart (/word/settings.xml)
		// Set overrideTableStyleFontSizeAndJustification to true,
		// like Word 2010/2013/2016.  Since v3.3.0
		DocumentSettingsPart dsp = new DocumentSettingsPart();
		wmlPack.getMainDocumentPart().addTargetPart(dsp);
		dsp.setJaxbElement(new CTSettings());
		dsp.setOverrideTableStyleFontSizeAndJustification(true);

		// Return the new package
		return wmlPack;

	}

	public void setDocSectionBreak(WordprocessingMLPackage wordPackage, String orientation) {
		try {
			SectPr sectPr = null;
			ObjectFactory objectFactory = new ObjectFactory();
			sectPr = objectFactory.createSectPr();

			PgSz landscape = new PgSz();

			if ("landscape".equalsIgnoreCase(orientation)) {
				landscape.setH(BigInteger.valueOf(11906));
				landscape.setW(BigInteger.valueOf(16383));
				/*sectPr = (org.docx4j.wml.SectPr)org.docx4j.XmlUtils.unmarshalString("<w:sectPr xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">"
				       + "<w:pgSz w:w=\"16839\" w:h=\"11907\" w:orient=\""+temp.orientation+"\"/>"
				       + "</w:sectPr>");*/
				landscape.setOrient(STPageOrientation.LANDSCAPE);
			} else {
				/*sectPr = (org.docx4j.wml.SectPr)org.docx4j.XmlUtils.unmarshalString("<w:sectPr xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">"
				             + "<w:pgSz w:w=\"16839\" w:h=\"11907\" />"                          + "</w:sectPr>");*/
				landscape.setOrient(STPageOrientation.PORTRAIT);
			}
			sectPr.setPgSz(landscape);
			P p = objectFactory.createP();
			PPr createPPr = objectFactory.createPPr();
			createPPr.setSectPr(sectPr);
			p.setPPr(createPPr);

			/*wordPackage.getMainDocumentPart().addAltChunk(
			      org.docx4j.openpackaging.parts.WordprocessingML.AltChunkType.Html,
			      sectionContent.toString().getBytes());*/
			/*org.docx4j.wml.Br objBr = new org.docx4j.wml.Br();
			objBr.setType(org.docx4j.wml.STBrType.PAGE);
			wordPackage.getMainDocumentPart().addObject(objBr);*/

			wordPackage.getMainDocumentPart().addObject(p);
		} catch (Exception e) {
			e.printStackTrace();
		}

	}

	private void changeOrientation(MainDocumentPart mdp, STPageOrientation stPageOrientation) {
		ObjectFactory objectFactory = new ObjectFactory();
		SectPr sectionLandscape = objectFactory.createSectPr();
		SectPr.PgSz landscape = new SectPr.PgSz();
		landscape.setOrient(stPageOrientation);
		landscape.setH(BigInteger.valueOf(11906));
		landscape.setW(BigInteger.valueOf(16383));
		sectionLandscape.setPgSz(landscape);
		org.docx4j.wml.P p = objectFactory.createP();
		PPr createPPr = objectFactory.createPPr();
		createPPr.setSectPr(sectionLandscape);
		p.setPPr(createPPr);
		mdp.addObject(p);
	}

	public static P newImage(WordprocessingMLPackage wordMLPackage, byte[] bytes, String filenameHint, String altText,
			int id1, int id2) throws Exception {

		Integer HEADER_TOP_OFFSET = 0;

		BinaryPartAbstractImage imagePart = BinaryPartAbstractImage.createImagePart(wordMLPackage, bytes);
		Inline inline = imagePart.createImageInline(filenameHint, altText, id1, id2, 8500, false);

		/*String anchorXml = XmlUtils.marshaltoString(inline, true, false, Context.jc, Namespaces.NS_WORD12, "anchor",
		        Inline.class);
		   
		     org.docx4j.dml.ObjectFactory dmlFactory = new org.docx4j.dml.ObjectFactory();
		    org.docx4j.dml.wordprocessingDrawing.ObjectFactory wordDmlFactory = new org.docx4j.dml.wordprocessingDrawing.ObjectFactory();
		
		
		Anchor anchor = (Anchor) XmlUtils.unmarshalString(anchorXml, Context.jc, Anchor.class);
		
		anchor.setSimplePos(dmlFactory.createCTPoint2D());
		anchor.getSimplePos().setX(20L);
		anchor.getSimplePos().setY(50L);
		anchor.setSimplePosAttr(false);
		anchor.setPositionH(wordDmlFactory.createCTPosH());
		anchor.getPositionH().setAlign(STAlignH.CENTER);
		anchor.getPositionH().setRelativeFrom(STRelFromH.MARGIN);
		anchor.setPositionV(wordDmlFactory.createCTPosV());
		anchor.getPositionV().setPosOffset(HEADER_TOP_OFFSET);
		anchor.getPositionV().setRelativeFrom(STRelFromV.PAGE);
		anchor.setWrapNone(wordDmlFactory.createCTWrapNone());*/

		ObjectFactory factory = new ObjectFactory();
		P p = factory.createP();
		R run = factory.createR();
		p.getContent().add(run);
		Drawing drawing = factory.createDrawing();
		run.getContent().add(drawing);
		drawing.getAnchorOrInline().add(inline);

		PPr pPr = p.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(JcEnumeration.CENTER);
		pPr.setJc(jc);
		p.setPPr(pPr);

		return p;
	}

	private static void addPageBreak(MainDocumentPart documentPart) {
		ObjectFactory objectFactory = new ObjectFactory();
		P paragraph = objectFactory.createP();
		R run = objectFactory.createR();
		P p = objectFactory.createP();
		// Create object for r
		R r = objectFactory.createR();
		p.getContent().add(r);
		// Create object for br
		Br br = objectFactory.createBr();
		r.getContent().add(br);
		br.setType(org.docx4j.wml.STBrType.PAGE);
		documentPart.addObject(p);
	}

	private String getAlphabet(int i) {
		return i < 0 ? "" : getAlphabet((i / 26) - 1) + (char) (65 + i % 26);
	}

	public Relationship createHeaderPart(WordprocessingMLPackage wordprocessingMLPackage, MainDocumentPart t,
			ObjectFactory factory, String imagePath, JcEnumeration imageAlignment, String headerTextMiddle,
			String headerTextRight) throws Exception {
		HeaderPart headerPart = new HeaderPart();
		Relationship rel = t.addTargetPart(headerPart);
		// After addTargetPart, so image can be added properly
		headerPart.setJaxbElement(getHdr(wordprocessingMLPackage, factory, headerPart, imagePath, imageAlignment,
				headerTextMiddle, headerTextRight));
		return rel;
	}

	public Relationship createHeaderPart(WordprocessingMLPackage wordprocessingMLPackage, MainDocumentPart t,
			ObjectFactory factory, String headerText) throws Exception {
		HeaderPart headerPart = new HeaderPart();
		Relationship rel = t.addTargetPart(headerPart);
		// After addTargetPart, so image can be added properly
		headerPart.setJaxbElement(getHdr(wordprocessingMLPackage, factory, headerPart, headerText));
		return rel;
	}

	public Hdr getHdr(WordprocessingMLPackage wordprocessingMLPackage, ObjectFactory factory, HeaderPart sourcePart,
			String imagePath, JcEnumeration imageAlignment, String headerTextMiddle, String headerTextRight)
			throws Exception {
		Hdr hdr = factory.createHdr();
		//String path = CommonConstants.DOCX_LOGO+"/docx-logo.png";
		//String path = CommonConstants.DOCX_LOGO+"/"+"ircon-report-header.png";
		P p = factory.createP();
		R r = factory.createR();
		if (!StringUtils.isEmpty(imagePath)) {
			File file = new File(imagePath);
			java.io.InputStream is = new java.io.FileInputStream(file);

			String filenameHint = null;
			String altText = null;

			int id1 = 0;
			int id2 = 1;
			p = newImage(wordprocessingMLPackage, factory, sourcePart, BufferUtil.getBytesFromInputStream(is), altText,
					filenameHint, id1, id2, imageAlignment);
		}

		hdr.getContent().add(p);

		/*RPr boldRPr = getRPr(factory, "Calibri", "000000", "20", STHint.EAST_ASIA,
				true, false, false, false);
		
		p = factory.createP();
		r = factory.createR();
		
		PPr pPr = p.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(JcEnumeration.CENTER);
		pPr.setJc(jc);
		p.setPPr(pPr);
		
		if(!StringUtils.isEmpty(headerTextMiddle)) {
			for (int i = 0; i < 9; i++) {
				R.Tab rtab = factory.createRTab();
			    JAXBElement<org.docx4j.wml.R.Tab> rtabWrapped = factory.createRTab(rtab);
			    r.getContent().add( rtabWrapped);
			}			
			p.getContent().add(r);
		
			Text txt = factory.createText();
			txt.setValue(headerTextMiddle);
			r = factory.createR();
			r.getContent().add(txt);
			r.setRPr(boldRPr);
			p.getContent().add(r);
		}
		
		if(!StringUtils.isEmpty(headerTextRight)) {
			for (int i = 0; i < 4; i++) {
				R.Tab rtab = factory.createRTab();
		        JAXBElement<org.docx4j.wml.R.Tab> rtabWrapped = factory.createRTab(rtab);
		        r.getContent().add( rtabWrapped);
			}
			Text txt = factory.createText();
			txt.setValue(headerTextRight);
			r = factory.createR();
			r.getContent().add(txt);
			r.setRPr(boldRPr);
			p.getContent().add(r);
		}
		
		hdr.getContent().add(p);*/

		/*******************************************************************************/

		RPr titleRpr = getRPr(factory, "Calibri", "000000", "24", STHint.EAST_ASIA, true, false, false, false);

		Tbl table = factory.createTbl();
		
		TblPr tableProps = new TblPr();
        CTTblLayoutType tblLayoutType = new CTTblLayoutType();
        STTblLayoutType stTblLayoutType = STTblLayoutType.FIXED;
        tblLayoutType.setType(stTblLayoutType);
        tableProps.setTblLayout(tblLayoutType);
        table.setTblPr(tableProps);
        
		Tr titleRow = factory.createTr();
		addTableCell(factory, wordprocessingMLPackage, titleRow, "", titleRpr, JcEnumeration.CENTER, true, "ffffff");
		addTableCell(factory, wordprocessingMLPackage, titleRow, headerTextMiddle, titleRpr, JcEnumeration.CENTER, true,
				"ffffff");
		addTableCell(factory, wordprocessingMLPackage, titleRow, headerTextRight, titleRpr, JcEnumeration.RIGHT, true,
				"ffffff");
		table.getContent().add(titleRow);
		setTableAlign(factory, table, JcEnumeration.CENTER);

		hdr.getContent().add(table);

		return hdr;
	}

	public Hdr getHdr(WordprocessingMLPackage wordprocessingMLPackage, ObjectFactory factory, HeaderPart sourcePart,
			String headerText) throws Exception {
		Hdr hdr = factory.createHdr();

		P p = factory.createP();
		R r = factory.createR();

		RPr boldRPr = getRPr(factory, "Calibri", "000000", "20", STHint.EAST_ASIA, true, false, false, false);

		if (!StringUtils.isEmpty(headerText)) {
			PPr pPr = p.getPPr();
			if (pPr == null) {
				pPr = factory.createPPr();
			}
			Jc jc = pPr.getJc();
			if (jc == null) {
				jc = new Jc();
			}
			jc.setVal(JcEnumeration.CENTER);
			pPr.setJc(jc);
			p.setPPr(pPr);

			Text txt = factory.createText();
			txt.setValue(headerText);
			r = factory.createR();
			r.getContent().add(txt);
			r.setRPr(boldRPr);
			p.getContent().add(r);
		}

		hdr.getContent().add(p);

		return hdr;
	}

	public P newImage(WordprocessingMLPackage wordMLPackage, ObjectFactory factory, HeaderPart sourcePart, byte[] bytes,
			String filenameHint, String altText, int id1, int id2, JcEnumeration jcEnumeration) throws Exception {
		BinaryPartAbstractImage imagePart = BinaryPartAbstractImage.createImagePart(wordMLPackage, sourcePart, bytes);
		Inline inline = imagePart.createImageInline(filenameHint, altText, id1, id2, false);
		P p = factory.createP();
		R run = factory.createR();
		p.getContent().add(run);
		Drawing drawing = factory.createDrawing();
		run.getContent().add(drawing);
		drawing.getAnchorOrInline().add(inline);
		PPr pPr = p.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(jcEnumeration);
		pPr.setJc(jc);
		p.setPPr(pPr);
		return p;
	}

	public void createHeaderReference(WordprocessingMLPackage wordprocessingMLPackage, MainDocumentPart t,
			ObjectFactory factory, Relationship relationship) throws InvalidFormatException {
		List<SectionWrapper> sections = wordprocessingMLPackage.getDocumentModel().getSections();
		SectPr sectPr = sections.get(sections.size() - 1).getSectPr();
		// There is always a section wrapper, but it might not contain a sectPr
		if (sectPr == null) {
			sectPr = factory.createSectPr();
			t.addObject(sectPr);
			sections.get(sections.size() - 1).setSectPr(sectPr);
		}
		/*HeaderReference headerReference = factory.createHeaderReference();
		headerReference.setId(relationship.getId());
		headerReference.setType(HdrFtrRef.FIRST);
		sectPr.getEGHdrFtrReferences().add(headerReference);*/

		HeaderReference headerReference = factory.createHeaderReference();
		headerReference = factory.createHeaderReference();
		headerReference.setId(relationship.getId());
		//headerReference.setType(HdrFtrRef.DEFAULT);
		headerReference.setType(HdrFtrRef.FIRST);
		sectPr.getEGHdrFtrReferences().add(headerReference);

		/*headerReference = factory.createHeaderReference();
		headerReference.setId(relationship.getId());
		//headerReference.setType(HdrFtrRef.DEFAULT);
		headerReference.setType(HdrFtrRef.FIRST);
		sectPr.getEGHdrFtrReferences().add(headerReference);*/

		BooleanDefaultTrue value = new BooleanDefaultTrue();
		value.setVal(Boolean.TRUE);
		sectPr.setTitlePg(value);
	}

	public void addPageBreak(WordprocessingMLPackage wordMLPackage, ObjectFactory factory) {
		MainDocumentPart documentPart = wordMLPackage.getMainDocumentPart();
		Br breakObj = new Br();
		breakObj.setType(STBrType.PAGE);
		P paragraph = factory.createP();
		paragraph.getContent().add(breakObj);
		documentPart.addObject(paragraph);
	}

	public void addEmptyParagraph(WordprocessingMLPackage wordMLPackage, MainDocumentPart t, ObjectFactory factory)
			throws Exception {
		RPr titleRPr = getRPr(factory, "Calibri", "000000", "28", STHint.EAST_ASIA, true, false, false, false);
		P paragraph = factory.createP();
		setParagraphAlign(factory, paragraph, JcEnumeration.CENTER);
		Text txt = factory.createText();
		txt.setValue("");
		R run = factory.createR();
		run.getContent().add(txt);
		run.setRPr(titleRPr);
		paragraph.getContent().add(run);
		t.addObject(paragraph);
	}

	public void addHeading(WordprocessingMLPackage wordMLPackage, MainDocumentPart t, ObjectFactory factory,
			String contentValue) throws Exception {
		RPr titleRPr = getRPr(factory, "Calibri", "000000", "28", STHint.EAST_ASIA, true, true, false, false);
		RPr boldRPr = getRPr(factory, "Calibri", "000000", "22", STHint.EAST_ASIA, true, false, false, false);
		RPr fontRPr = getRPr(factory, "Calibri", "000000", "20", STHint.EAST_ASIA, false, false, false, false);

		P paragraph = factory.createP();
		setParagraphAlign(factory, paragraph, JcEnumeration.CENTER);
		Text txt = factory.createText();
		txt.setValue(contentValue);
		R run = factory.createR();
		run.getContent().add(txt);
		run.setRPr(titleRPr);
		paragraph.getContent().add(run);
		t.addObject(paragraph);
	}

	public RPr getRPr(ObjectFactory factory, String fontFamily, String colorVal, String fontSize, STHint sTHint,
			boolean isBlod, boolean isUnderLine, boolean isItalic, boolean isStrike) {
		RPr rPr = factory.createRPr();
		RFonts rf = new RFonts();
		rf.setHint(sTHint);
		rf.setAscii(fontFamily);
		rf.setHAnsi(fontFamily);
		rPr.setRFonts(rf);

		BooleanDefaultTrue bdt = factory.createBooleanDefaultTrue();
		rPr.setBCs(bdt);
		if (isBlod) {
			rPr.setB(bdt);
		}
		if (isItalic) {
			rPr.setI(bdt);
		}
		if (isStrike) {
			rPr.setStrike(bdt);
		}
		if (isUnderLine) {
			U underline = new U();
			underline.setVal(UnderlineEnumeration.SINGLE);
			rPr.setU(underline);
		}

		Color color = new Color();
		color.setVal(colorVal);
		rPr.setColor(color);

		HpsMeasure sz = new HpsMeasure();
		sz.setVal(new BigInteger(fontSize));
		rPr.setSz(sz);
		rPr.setSzCs(sz);
		return rPr;
	}

	public void setParagraphAlign(ObjectFactory factory, P p, JcEnumeration jcEnumeration) {
		PPr pPr = p.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(jcEnumeration);
		pPr.setJc(jc);
		p.setPPr(pPr);
	}

	public Relationship createFooterPageNumPart(WordprocessingMLPackage wordprocessingMLPackage, MainDocumentPart t,
			ObjectFactory factory) throws Exception {
		FooterPart footerPart = new FooterPart();
		footerPart.setPackage(wordprocessingMLPackage);
		footerPart.setJaxbElement(createFooterWithPageNr(factory));
		return t.addTargetPart(footerPart);
	}

	public Ftr createFooterWithPageNr(ObjectFactory factory) {
		Ftr ftr = factory.createFtr();
		P paragraph = factory.createP();
		RPr fontRPr = getRPr(factory, "Calibri", "000000", "20", STHint.EAST_ASIA, false, false, false, false);
		R run = factory.createR();
		run.setRPr(fontRPr);
		paragraph.getContent().add(run);

		addPageTextField(factory, paragraph, "Page ");
		addFieldBegin(factory, paragraph);
		addPageNumberField(factory, paragraph);
		addFieldEnd(factory, paragraph);
		addPageTextField(factory, paragraph, " of ");

		//addPageTextField(factory, paragraph, "Test");
		addFieldBegin(factory, paragraph);
		addTotalPageNumberField(factory, paragraph);
		addFieldEnd(factory, paragraph);
		//addPageTextField(factory, paragraph, "Test");
		setParagraphAlign(factory, paragraph, JcEnumeration.CENTER);
		ftr.getContent().add(paragraph);
		return ftr;
	}

	public void addFieldBegin(ObjectFactory factory, P paragraph) {
		R run = factory.createR();
		FldChar fldchar = factory.createFldChar();
		fldchar.setFldCharType(STFldCharType.BEGIN);
		run.getContent().add(fldchar);
		paragraph.getContent().add(run);
	}

	public void addFieldEnd(ObjectFactory factory, P paragraph) {
		FldChar fldcharend = factory.createFldChar();
		fldcharend.setFldCharType(STFldCharType.END);
		R run3 = factory.createR();
		run3.getContent().add(fldcharend);
		paragraph.getContent().add(run3);
	}

	public void addPageNumberField(ObjectFactory factory, P paragraph) {
		R run = factory.createR();
		Text txt = new Text();
		txt.setSpace("preserve");
		txt.setValue("PAGE  \\* MERGEFORMAT ");
		run.getContent().add(factory.createRInstrText(txt));
		paragraph.getContent().add(run);
	}

	public void addTotalPageNumberField(ObjectFactory factory, P paragraph) {
		R run = factory.createR();
		Text txt = new Text();
		txt.setSpace("preserve");
		txt.setValue("NUMPAGES  \\* MERGEFORMAT ");
		run.getContent().add(factory.createRInstrText(txt));
		paragraph.getContent().add(run);
	}

	private void addPageTextField(ObjectFactory factory, P paragraph, String value) {
		R run = factory.createR();
		Text txt = new Text();
		txt.setSpace("preserve");
		txt.setValue(value);
		run.getContent().add(txt);
		paragraph.getContent().add(run);
	}

	public void createFooterReference(WordprocessingMLPackage wordprocessingMLPackage, MainDocumentPart t,
			ObjectFactory factory, Relationship relationship) throws InvalidFormatException {
		List<SectionWrapper> sections = wordprocessingMLPackage.getDocumentModel().getSections();
		SectPr sectPr = sections.get(sections.size() - 1).getSectPr();
		// There is always a section wrapper, but it might not contain a sectPr
		if (sectPr == null) {
			sectPr = factory.createSectPr();
			t.addObject(sectPr);
			sections.get(sections.size() - 1).setSectPr(sectPr);
		}
		FooterReference footerReference = factory.createFooterReference();
		footerReference.setId(relationship.getId());
		footerReference.setType(HdrFtrRef.FIRST);
		sectPr.getEGHdrFtrReferences().add(footerReference);

		footerReference = factory.createFooterReference();
		footerReference.setId(relationship.getId());
		footerReference.setType(HdrFtrRef.DEFAULT);
		sectPr.getEGHdrFtrReferences().add(footerReference);
	}

	public Hdr getTextHdr(WordprocessingMLPackage wordprocessingMLPackage, ObjectFactory factory, Part sourcePart,
			String content, JcEnumeration jcEnumeration) throws Exception {
		Hdr hdr = factory.createHdr();
		P headP = factory.createP();
		Text text = factory.createText();
		text.setValue(content);
		R run = factory.createR();
		run.getContent().add(text);
		headP.getContent().add(run);

		PPr pPr = headP.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(jcEnumeration);
		pPr.setJc(jc);
		headP.setPPr(pPr);
		hdr.getContent().add(headP);
		return hdr;
	}

	public Ftr getTextFtr(WordprocessingMLPackage wordprocessingMLPackage, ObjectFactory factory, Part sourcePart,
			String content, JcEnumeration jcEnumeration) throws Exception {
		Ftr ftr = factory.createFtr();
		P footerP = factory.createP();
		Text text = factory.createText();
		text.setValue(content);
		R run = factory.createR();
		run.getContent().add(text);
		footerP.getContent().add(run);

		PPr pPr = footerP.getPPr();
		if (pPr == null) {
			pPr = factory.createPPr();
		}
		Jc jc = pPr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(jcEnumeration);
		pPr.setJc(jc);
		footerP.setPPr(pPr);
		ftr.getContent().add(footerP);
		return ftr;
	}

	public void addTableCell(ObjectFactory factory, WordprocessingMLPackage wordMLPackage, Tr tableRow, String content,
			RPr rpr, JcEnumeration jcEnumeration, boolean hasBgColor, String backgroudColor) {
		Tc tableCell = factory.createTc();
		P p = factory.createP();
		setParagraphAlign(factory, p, jcEnumeration);
		//Text t = factory.createText();
		//t.setValue(content);
		R run = factory.createR();
		run.setRPr(rpr);

		//run.getContent().add(t);

		p.getContent().add(run);
		if (content != null) {
			String[] contentArr = content.split("\n");
			Text text = factory.createText();
			text.setSpace("preserve");
			text.setValue(contentArr[0]);
			run.getContent().add(text);

			for (int i = 1, len = contentArr.length; i < len; i++) {
				Br br = factory.createBr();
				run.getContent().add(br);
				text = factory.createText();
				text.setSpace("preserve");
				text.setValue(contentArr[i]);
				run.getContent().add(text);
			}
		}

		TcPr tcPr = tableCell.getTcPr();
		if (tcPr == null) {
			tcPr = factory.createTcPr();
		}

		CTVerticalJc valign = factory.createCTVerticalJc();
		valign.setVal(STVerticalJc.CENTER);
		tcPr.setVAlign(valign);

		//Removing space in cells
		PPr pPr = factory.createPPr();
		Spacing spacing = new Spacing();
		spacing.setBefore(BigInteger.TWO);
		spacing.setAfter(BigInteger.TWO);
		//spacing.setAfterLines(BigInteger.TEN);
		//spacing.setBeforeLines(BigInteger.TEN);
		pPr.setSpacing(spacing);

		Jc justification = factory.createJc();
		justification.setVal(jcEnumeration);
		pPr.setJc(justification);

		p.setPPr(pPr);

		tableCell.getContent().add(p);
		if (hasBgColor) {
			CTShd shd = tcPr.getShd();
			if (shd == null) {
				shd = factory.createCTShd();
			}
			shd.setColor("auto");
			shd.setFill(backgroudColor);
			tcPr.setShd(shd);
		}

		TcBorders tcb = factory.createTcPrInnerTcBorders();
		CTBorder ctb = factory.createCTBorder();
		STBorder stb = STBorder.NONE;
		ctb.setVal(stb);
		tcb.setBottom(ctb);
		tcb.setRight(ctb);
		tcb.setLeft(ctb);
		tcb.setTop(ctb);
		tcPr.setTcBorders(tcb);

		tableCell.setTcPr(tcPr);

		tableRow.getContent().add(tableCell);
	}

	public static void setTableAlign(ObjectFactory factory, Tbl table, JcEnumeration jcEnumeration) {
		TblPr tablePr = table.getTblPr();
		if (tablePr == null) {
			tablePr = factory.createTblPr();
		}
		Jc jc = tablePr.getJc();
		if (jc == null) {
			jc = new Jc();
		}
		jc.setVal(jcEnumeration);
		tablePr.setJc(jc);

		TblWidth tblwidth = factory.createTblWidth();
		tblwidth.setW(BigInteger.valueOf(5000)); // 5000 = 100%
		tblwidth.setType("pct");
		tablePr.setTblW(tblwidth);

		table.setTblPr(tablePr);
	}
	
	@PostMapping("/generate-issues-summary-report")
	public ResponseEntity<byte[]> generateIssuesSummaryReport(@RequestBody Issue obj) {
	    try {
	        String currentDate = new SimpleDateFormat("yyyy-MM-dd").format(new Date());

	        byte[] fileBytes = buildIssuesSummaryReport(currentDate, obj);

	        HttpHeaders headers = new HttpHeaders();
	        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
	        headers.setContentDisposition(
	                ContentDisposition.attachment()
	                        .filename("Issues Summary Report - " + currentDate + ".docx")
	                        .build()
	        );

	        return new ResponseEntity<>(fileBytes, headers, HttpStatus.OK);

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
	    }
	}

	@GetMapping("/issues-summary-report/{workId}")
	public ResponseEntity<byte[]> issuesSummaryReportByWork(
	        @PathVariable("workId") String workId) {

	    try {
	        Issue obj = new Issue();
	        obj.setWork_id_fk(workId);

	        String currentDate = new SimpleDateFormat("yyyy-MM-dd").format(new Date());

	        byte[] fileBytes = buildIssuesSummaryReport(currentDate, obj);

	        HttpHeaders headers = new HttpHeaders();
	        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
	        headers.setContentDisposition(
	                ContentDisposition.attachment()
	                        .filename("Issues Summary Report - " + currentDate + ".docx")
	                        .build()
	        );

	        return new ResponseEntity<>(fileBytes, headers, HttpStatus.OK);

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
	    }
	}

	private byte[] buildIssuesSummaryReport(String currentDate, Issue obj) throws Exception {

	    SimpleDateFormat df = new SimpleDateFormat("dd-MM-yyyy hh:mm aa");
	    String reportCreatedDate = df.format(new Date());

	    List<Issue> issuesCounts = issueService.getIssuesSummaryData(obj);

	    boolean landscape = false;

	    WordprocessingMLPackage wordMLPackage =
	            WordprocessingMLPackage.createPackage(PageSizePaper.A4, landscape);

	    MainDocumentPart mp = wordMLPackage.getMainDocumentPart();
	    ObjectFactory factory = Context.getWmlObjectFactory();

	 // Get configured Storage directory and remove unwanted whitespace
	    String basePath = storageBasePath == null
	            ? ""
	            : storageBasePath.trim();

	    System.out.println("Storage Base Path = [" + storageBasePath + "]");
	    System.out.println("Trimmed Base Path = [" + basePath + "]");

	    // Construct image directory
	    Path imageDirectory = Paths.get(
	            basePath,
	            "resources",
	            "images"
	    ).toAbsolutePath().normalize();

	    System.out.println("Image Directory = [" + imageDirectory + "]");

	    // Expected logo
	    Path logoPath = imageDirectory.resolve("report_logo_swrpmis.png");

	    // Validate logo
	    if (!Files.exists(logoPath) || !Files.isRegularFile(logoPath)) {
	        throw new FileNotFoundException(
	                "Report logo not found: " + logoPath
	        );
	    }

	    String imagePath = logoPath.toString();

	    System.out.println("Final Logo Path = [" + imagePath + "]");
	    System.out.println("Logo Exists = " + Files.exists(logoPath));

	    // If the expected file does not exist, search for another image
	    if (!Files.isRegularFile(logoPath)) {
	        if (Files.isDirectory(imageDirectory)) {
	            try (Stream<Path> files = Files.list(imageDirectory)) {
	                logoPath = files
	                        .filter(Files::isRegularFile)
	                        .filter(path -> {
	                            String name = path.getFileName()
	                                    .toString().toLowerCase(Locale.ROOT);
	                            return name.endsWith(".png")
	                                    || name.endsWith(".jpg")
	                                    || name.endsWith(".jpeg")
	                                    || name.endsWith(".gif")
	                                    || name.endsWith(".bmp");
	                        })
	                        .findFirst()
	                        .orElse(null);
	            }
	        } else {
	            logoPath = null;
	        }
	    }

	    // Stop with a useful error if no image is available
	    if (logoPath == null || !Files.isRegularFile(logoPath)) {
	        String directoryContents = "Directory does not exist.";

	        if (Files.isDirectory(imageDirectory)) {
	            try (Stream<Path> files = Files.list(imageDirectory)) {
	                directoryContents = files
	                        .map(path -> path.getFileName().toString())
	                        .collect(Collectors.joining(", "));
	            }
	        }

	        throw new FileNotFoundException(
	                "No logo image found in: " + imageDirectory
	                        + ". Files found: " + directoryContents
	        );
	    }


	    String headerTextMiddle = "Project Issues Summary";
	    String headerTextRight = reportCreatedDate;

	    Relationship relationship = createHeaderPart(
	            wordMLPackage,
	            mp,
	            factory,
	            imagePath,
	            JcEnumeration.CENTER,
	            headerTextMiddle,
	            headerTextRight
	    );

	    createHeaderReference(wordMLPackage, mp, factory, relationship);

	    relationship = createFooterPageNumPart(wordMLPackage, mp, factory);
	    createFooterReference(wordMLPackage, mp, factory, relationship);

	    DocxTableCreation.createTableForIssuesSummaryReport(
	            wordMLPackage,
	            mp,
	            factory,
	            issuesCounts
	    );

	    try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
	        wordMLPackage.save(bos);
	        return bos.toByteArray();
	    }
	}
}
