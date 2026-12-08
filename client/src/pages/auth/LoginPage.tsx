import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { FormField } from '../../components/forms/FormField';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../utils/format';

const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      const loggedInUser = await login(values);
      if (loggedInUser.role === 'TENANT' && loggedInUser.mustChangePassword) {
        navigate(ROUTES.CHANGE_PASSWORD, { replace: true });
        return;
      }
      navigate(
        loggedInUser.role === 'OWNER'
          ? ROUTES.OWNER_DASHBOARD
          : ROUTES.TENANT_DASHBOARD,
        { replace: true }
      );
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Đăng nhập thất bại.'));
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader
          title="Đăng nhập hệ thống"
          subtitle="Sử dụng tài khoản Chủ nhà (Owner) hoặc Người thuê (Tenant)"
        />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {submitError && <Alert variant="danger">{submitError}</Alert>}

            <FormField
              label="Email"
              htmlFor="login-email"
              required
              error={errors.email?.message}
            >
              <Input
                id="login-email"
                type="email"
                placeholder="owner@example.com"
                hasError={Boolean(errors.email)}
                {...register('email')}
              />
            </FormField>

            <FormField
              label="Mật khẩu"
              htmlFor="login-password"
              required
              error={errors.password?.message}
            >
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                hasError={Boolean(errors.password)}
                {...register('password')}
              />
            </FormField>

            <Button
              type="submit"
              className="w-full"
              isLoading={isSubmitting}
              leftIcon={<LogIn className="h-4 w-4" />}
            >
              Đăng nhập
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
