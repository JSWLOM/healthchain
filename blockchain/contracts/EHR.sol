    // SPDX-License-Identifier: MIT
    pragma solidity ^0.8.20;
    
    /**
     * @title EHR
     * @dev An EHR smart contract with upload-only permissions for diagnostic centers.
     */
    contract EHR {
    
        struct Record {
            string cid;
            string patientId;
            string uploaderId;
            string fileType;
            uint256 timestamp;
        }
    
        mapping(string => Record[]) private records;
    
        // Access Control for Doctors (read/write)
        mapping(string => mapping(string => bool)) private doctorAccessControl;
        
        // Access Control for Diagnostic Centers (write-only)
        mapping(string => mapping(string => bool)) private diagnosticAccessControl;
    
        function addRecord(string memory _cid, string memory _patientId, string memory _uploaderId, string memory _fileType) public {
            records[_patientId].push(Record({ cid: _cid, patientId: _patientId, uploaderId: _uploaderId, fileType: _fileType, timestamp: block.timestamp }));
        }
    
        function getRecords(string memory _patientId) public view returns (Record[] memory) {
            return records[_patientId];
        }
        
        // --- Doctor Access (Read/Write) ---
        function grantDoctorAccess(string memory _patientId, string memory _doctorId) public {
            doctorAccessControl[_patientId][_doctorId] = true;
        }
    
        function revokeDoctorAccess(string memory _patientId, string memory _doctorId) public {
            doctorAccessControl[_patientId][_doctorId] = false;
        }
    
        function getRecordsForDoctor(string memory _patientId, string memory _doctorId) public view returns (Record[] memory) {
            require(doctorAccessControl[_patientId][_doctorId], "Access Denied: Doctor does not have permission.");
            return records[_patientId];
        }
    
        // --- Diagnostic Center Access (Write-Only) ---
        function grantDiagnosticAccess(string memory _patientId, string memory _diagnosticId) public {
            diagnosticAccessControl[_patientId][_diagnosticId] = true;
        }
    
        function revokeDiagnosticAccess(string memory _patientId, string memory _diagnosticId) public {
            diagnosticAccessControl[_patientId][_diagnosticId] = false;
        }
    
        // NEW function to check for upload permission
        function checkDiagnosticAccess(string memory _patientId, string memory _diagnosticId) public view returns (bool) {
            return diagnosticAccessControl[_patientId][_diagnosticId];
        }
    }
    

