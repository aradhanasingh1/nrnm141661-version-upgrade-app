import React from 'react'
import ApplicationKYC from '../../components/Applications/ApplicationKYC'
import MainLayout from '../../components/Layout/MainLayout'

export default function KycPage() {
    
  return(
  <MainLayout title='Applicant KYC Details'> 
  <ApplicationKYC />
  </MainLayout>
  )
}