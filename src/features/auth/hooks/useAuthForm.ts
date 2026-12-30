"use client";
// React Hook Form set up the same way for every auth form. An error shows on submit, or on leaving a field with
// something in it, and goes away while typing. Submitting with errors moves the focus to the first one.
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { z } from "zod";
import { errorMessage } from "@/services/core";

export function useAuthForm<T extends FieldValues>(schema: z.ZodType<T, T>, defaultValues: DefaultValues<T>) {
  const form = useForm<T>({ resolver: zodResolver(schema), defaultValues, reValidateMode: "onSubmit" });
  const { errors, isSubmitting } = form.formState;

  /** Props for an <Input>. Its label, type and so on stay with the form. */
  const field = (name: Path<T>) => ({
    ...form.register(name, {
      onChange: () => {
        form.clearErrors(name);
        form.clearErrors("root");
      },
      onBlur: () => {
        if (form.getValues(name)) void form.trigger(name);
      },
    }),
    error: errors[name]?.message as string | undefined,
  });

  /** Runs `action` with valid values. What it throws shows above the button, unless `onError` places it. */
  const submit = (action: (values: T) => Promise<void>, onError?: (e: unknown) => boolean) =>
    form.handleSubmit(async (values) => {
      try {
        await action(values);
      } catch (e) {
        if (!onError?.(e)) form.setError("root", { message: errorMessage(e) });
      }
    });

  return { form, field, submit, pending: isSubmitting, serverError: errors.root?.message };
}
